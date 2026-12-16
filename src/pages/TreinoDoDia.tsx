import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeftRight, Check, ChevronLeft, Footprints, Plus, Timer, X } from 'lucide-react'
import { useExercicios, useHistoricoSeries, useRotina, useSessao, useTreinoMutacoes, type SerieHistorico } from '@/hooks/useTreino'
import { usePerfilPronto } from '@/hooks/usePerfil'
import { Barra, Botao, Caixa, Card, Carregando, Erro, Etiqueta, Folha, cx } from '@/components/ui'
import { DIAS_LONGOS, ddmm, diaSemana } from '@/lib/datas'
import { num, lerNumero, sinal } from '@/lib/numeros'
import { ESTEIRA_DO_MES, MINUTOS_ESTEIRA, mesDoPlano } from '@/lib/plano'
import { DESCANSO_SEGUNDOS, exercicioFeito, exerciciosDaSessao, sugestaoProxima, type ItemSessao } from '@/lib/treino'
import type { Esteira, Exercicio, Serie, Sessao, TipoEsteira } from '@/lib/tipos'
import { IconeEquipamento } from '@/components/IconeEquipamento'

/** Séries da última vez que o exercício foi feito (em outra sessão). */
function ultimaVez(hist: SerieHistorico[], exercicioId: string, sessao: Sessao): SerieHistorico[] {
  const outras = hist.filter((s) => s.exercicio_id === exercicioId && s.sessao_id !== sessao.id)
  const anteriores = outras.filter((s) => s.data <= sessao.data)
  const base = anteriores.length ? anteriores : outras
  if (!base.length) return []
  const ultimaSessao = base[base.length - 1].sessao_id
  return base.filter((s) => s.sessao_id === ultimaSessao).sort((a, b) => a.numero - b.numero)
}

const resumoSeries = (lista: { carga_kg: number | null; reps: number | null }[]) => {
  if (!lista.length) return ''
  const carga = Math.max(...lista.map((s) => s.carga_kg ?? 0))
  return `${num(carga)} kg × ${lista.map((s) => s.reps ?? '—').join(' · ')}`
}

export default function TreinoDoDia() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const perfil = usePerfilPronto()
  const sessaoQ = useSessao(id)
  const rotinaQ = useRotina()
  const exQ = useExercicios()
  const histQ = useHistoricoSeries()
  const { atualizarSessoes, salvarSeries, salvarEsteira } = useTreinoMutacoes()

  const [aberto, setAberto] = useState<string | null>(null)
  const [descanso, setDescanso] = useState<{ ate: number; ex: string } | null>(null)
  const [trocando, setTrocando] = useState<ItemSessao | null>(null)
  const [adicionando, setAdicionando] = useState(false)

  const dados = sessaoQ.data
  const rotina = dados && rotinaQ.data?.porId.get(dados.sessao.rotina_id)
  const itens = useMemo(() => (dados ? exerciciosDaSessao(dados.sessao, rotina) : []), [dados, rotina])

  if (sessaoQ.error || rotinaQ.error || exQ.error) return <div className="pt-seguro"><Erro erro={sessaoQ.error ?? rotinaQ.error ?? exQ.error} /></div>
  if (!dados || !rotinaQ.data || !exQ.data || !histQ.data) return <Carregando />

  const { sessao, series, esteira } = dados
  const feito = sessao.status === 'feito'
  const feitos = itens.filter((i) => exercicioFeito(i, series)).length + (esteira?.feita ? 1 : 0)
  const total = itens.length + 1
  const ativo = aberto ?? itens.find((i) => !exercicioFeito(i, series))?.exercicioId ?? null
  const mes = mesDoPlano(perfil.inicio_plano, sessao.data)

  const garantirInicio = () => {
    if (!sessao.inicio && !feito) atualizarSessoes.mutate([{ id: sessao.id, inicio: new Date().toISOString() }])
  }
  const salvar = (lista: Omit<Serie, 'id'>[], iniciarDescanso: string | null) => {
    garantirInicio()
    salvarSeries.mutate(lista)
    if (iniciarDescanso) setDescanso({ ate: Date.now() + DESCANSO_SEGUNDOS * 1000, ex: iniciarDescanso })
  }

  const finalizar = () => {
    if (feitos < total && !confirm(`Faltam ${total - feitos} de ${total}. Finalizar mesmo assim?`)) return
    const agora = new Date().toISOString()
    atualizarSessoes.mutate([{ id: sessao.id, status: 'feito', fim: agora, inicio: sessao.inicio ?? agora }], { onSuccess: () => nav('/treino') })
  }
  const reabrir = () => atualizarSessoes.mutate([{ id: sessao.id, status: sessao.movido_de ? 'movido' : 'planejado', fim: null }])

  const subtitulo = [
    `${DIAS_LONGOS[diaSemana(sessao.data)]}, ${ddmm(sessao.data)}`,
    sessao.movido_de && `movido de ${DIAS_LONGOS[diaSemana(sessao.movido_de)].toLowerCase()}`,
    sessao.juntado_com && 'versão curta',
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <>
      <header className="-mx-5 mb-4 bg-degrade-diag px-5 pb-5 pt-seguro">
        <div className="flex items-center justify-between">
          <button aria-label="Voltar" onClick={() => nav('/treino')} className="grid size-11 place-items-center rounded-full bg-white/15">
            <ChevronLeft className="size-6" />
          </button>
          <Cronometro inicio={sessao.inicio} fim={sessao.fim} onIniciar={feito ? undefined : garantirInicio} />
        </div>
        <h1 className="mt-3 text-[30px] font-extrabold leading-tight">{rotina?.nome_treino ?? 'Treino'}</h1>
        <p className="text-[16px] text-white/75">{subtitulo}</p>
        <Barra valor={feitos / total} cor="bg-white/60" fundo="bg-white/20" className="mt-4" />
        <p className="mt-3 text-[14px] text-white/75">
          {feitos} de {total} feitos · solte o ar na força, nunca prenda a respiração
        </p>
      </header>

      <div className="space-y-3">
        {itens.map((item) => {
          const ex = exQ.data.porId.get(item.exercicioId)
          if (!ex) return null
          return (
            <CardExercicio
              key={item.exercicioId}
              item={item}
              ex={ex}
              original={exQ.data.porId.get(item.original)}
              sessao={sessao}
              series={series.filter((s) => s.exercicio_id === item.exercicioId)}
              ultima={ultimaVez(histQ.data, item.exercicioId, sessao)}
              aberto={ativo === item.exercicioId}
              onAbrir={() => setAberto(ativo === item.exercicioId ? '__nenhum' : item.exercicioId)}
              onSalvar={salvar}
              descanso={descanso?.ex === item.exercicioId ? descanso.ate : null}
              onFimDescanso={() => setDescanso(null)}
              onTrocar={() => setTrocando(item)}
              onRemover={
                item.extra ? () => atualizarSessoes.mutate([{ id: sessao.id, extras: sessao.extras.filter((e) => e !== item.exercicioId) }]) : undefined
              }
            />
          )
        })}

        <CardEsteira key={esteira?.id ?? 'nova'} sessao={sessao} esteira={esteira} mes={mes} onSalvar={(e) => { garantirInicio(); salvarEsteira.mutate(e) }} />

        <button
          onClick={() => setAdicionando(true)}
          className="flex min-h-[60px] w-full items-center justify-center gap-2 rounded-[20px] border-2 border-dashed border-borda-forte text-[17px] font-bold text-white/90"
        >
          <Plus className="size-5" /> Adicionar exercício
        </button>

        {feito ? (
          <Botao variante="secundario" className="w-full" onClick={reabrir} carregando={atualizarSessoes.isPending}>
            Treino finalizado · reabrir
          </Botao>
        ) : (
          <Botao className="w-full" onClick={finalizar} carregando={atualizarSessoes.isPending}>
            Finalizar treino
          </Botao>
        )}
      </div>

      <FolhaTrocar
        item={trocando}
        sessao={sessao}
        porId={exQ.data.porId}
        onFechar={() => setTrocando(null)}
        onEscolher={(trocas) => {
          atualizarSessoes.mutate([{ id: sessao.id, trocas }])
          setTrocando(null)
        }}
      />
      <FolhaAdicionar
        aberta={adicionando}
        lista={exQ.data.lista.filter((e) => !itens.some((i) => i.exercicioId === e.id))}
        onFechar={() => setAdicionando(false)}
        onEscolher={(exId) => {
          atualizarSessoes.mutate([{ id: sessao.id, extras: [...sessao.extras, exId] }])
          setAdicionando(false)
          setAberto(exId)
        }}
      />
    </>
  )
}

// ---------------------------------------------------------------------------

function Cronometro({ inicio, fim, onIniciar }: { inicio: string | null; fim: string | null; onIniciar?: () => void }) {
  const [agora, setAgora] = useState(Date.now())
  useEffect(() => {
    if (!inicio || fim) return
    const t = setInterval(() => setAgora(Date.now()), 1000)
    return () => clearInterval(t)
  }, [inicio, fim])
  if (!inicio)
    return (
      <button onClick={onIniciar} disabled={!onIniciar} className="flex min-h-[44px] items-center gap-2 rounded-full bg-white/15 px-4 text-[17px] font-bold">
        <Timer className="size-5" /> {onIniciar ? 'Começar' : '—'}
      </button>
    )
  const seg = Math.max(0, Math.floor(((fim ? new Date(fim).getTime() : agora) - new Date(inicio).getTime()) / 1000))
  const h = Math.floor(seg / 3600)
  const mm = String(Math.floor((seg % 3600) / 60)).padStart(h ? 2 : 1, '0')
  const ss = String(seg % 60).padStart(2, '0')
  return (
    <span className="flex min-h-[44px] items-center gap-2 rounded-full bg-white/15 px-4 text-[20px] font-extrabold tabular-nums">
      <Timer className="size-5" /> {h ? `${h}:` : ''}
      {mm}:{ss}
    </span>
  )
}

function Descanso({ ate, onFim }: { ate: number; onFim: () => void }) {
  const [agora, setAgora] = useState(Date.now())
  const resta = Math.max(0, Math.ceil((ate - agora) / 1000))
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 250)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    if (resta === 0) {
      navigator.vibrate?.([200, 100, 200])
      onFim()
    }
  }, [resta, onFim])
  return (
    <div className="mt-3 flex items-center justify-between rounded-2xl bg-alerta-fundo py-2 pl-4 pr-2">
      <span className="text-[17px] font-bold text-alerta-texto">Descanso</span>
      <span className="text-[28px] font-extrabold tabular-nums text-alerta-texto">
        {Math.floor(resta / 60)}:{String(resta % 60).padStart(2, '0')}
      </span>
      <button onClick={onFim} className="min-h-[44px] rounded-full bg-black/60 px-5 text-[16px] font-bold text-alerta-texto">
        Pular
      </button>
    </div>
  )
}

type PropsExercicio = {
  item: ItemSessao
  ex: Exercicio
  original?: Exercicio
  sessao: Sessao
  series: Serie[]
  ultima: SerieHistorico[]
  aberto: boolean
  onAbrir: () => void
  onSalvar: (lista: Omit<Serie, 'id'>[], descansoDe: string | null) => void
  descanso: number | null
  onFimDescanso: () => void
  onTrocar: () => void
  onRemover?: () => void
}

function CardExercicio({ item, ex, original, sessao, series, ultima, aberto, onAbrir, onSalvar, descanso, onFimDescanso, onTrocar, onRemover }: PropsExercicio) {
  const numeros = Array.from({ length: item.series }, (_, i) => i + 1)
  const doNumero = (n: number) => series.find((s) => s.numero === n)
  const [valores, setValores] = useState<Record<number, { kg: string; reps: string }>>(() =>
    Object.fromEntries(numeros.map((n) => [n, { kg: doNumero(n)?.carga_kg?.toString().replace('.', ',') ?? '', reps: doNumero(n)?.reps?.toString() ?? '' }])),
  )
  const sugestao = sugestaoProxima(ultima, ex, item.repsMax, item.series)
  const phKg = (n: number) => (sugestao ? num(sugestao.subir ? sugestao.carga : (ultima.find((u) => u.numero === n)?.carga_kg ?? sugestao.carga)) : '')
  const phReps = (n: number) => String(sugestao?.subir ? item.repsMin : (ultima.find((u) => u.numero === n)?.reps ?? item.repsMax))

  const feitas = series.filter((s) => s.feita).length
  const completo = feitas >= item.series
  const montar = (n: number, feita: boolean): Omit<Serie, 'id'> => {
    const v = valores[n] ?? { kg: '', reps: '' }
    return {
      sessao_id: sessao.id,
      exercicio_id: item.exercicioId,
      numero: n,
      carga_kg: lerNumero(v.kg) ?? lerNumero(phKg(n)),
      reps: lerNumero(v.reps) ?? lerNumero(phReps(n)),
      feita,
    }
  }
  const salvarCampo = (n: number) => {
    const atual = doNumero(n)
    const s = montar(n, atual?.feita ?? false)
    if (!atual && lerNumero(valores[n]?.kg ?? '') == null && lerNumero(valores[n]?.reps ?? '') == null) return
    if (atual && atual.carga_kg === s.carga_kg && atual.reps === s.reps) return
    onSalvar([s], null)
  }
  const marcarSerie = (n: number, feita: boolean) => {
    const s = montar(n, feita)
    setValores((v) => ({ ...v, [n]: { kg: s.carga_kg?.toString().replace('.', ',') ?? '', reps: s.reps?.toString() ?? '' } }))
    onSalvar([s], feita ? item.exercicioId : null)
  }
  const marcarTodas = (feita: boolean) => onSalvar(numeros.map((n) => montar(n, feita)), null)

  const feitasOrdenadas = series.filter((s) => s.feita).sort((a, b) => a.numero - b.numero)
  const cargaHoje = feitasOrdenadas.length ? Math.max(...feitasOrdenadas.map((s) => s.carga_kg ?? 0)) : null
  const cargaAntes = ultima.length ? Math.max(...ultima.map((s) => s.carga_kg ?? 0)) : null
  const diferenca = cargaHoje != null && cargaAntes != null ? cargaHoje - cargaAntes : 0
  const trocado = item.exercicioId !== item.original

  return (
    <Card className={cx('!p-4', aberto && 'border-2 !border-roxo')}>
      <div className="flex items-start gap-1" onClick={onAbrir}>
        <Caixa marcada={completo} onChange={(v) => marcarTodas(v)} rotulo={`${ex.nome} feito`} className="-ml-2 -mt-1.5" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="pt-1 text-[19px] font-bold leading-snug">{ex.nome}</h3>
            <span className={cx('shrink-0 pt-1.5 text-[16px]', completo ? 'font-bold text-sucesso' : feitas > 0 ? 'font-bold text-alerta' : 'text-texto-2')}>
              {feitas > 0 || completo ? `${feitas}/${item.series}` : `${item.series} × ${item.repsMin}–${item.repsMax}`}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {ex.equipamentos.map((e) => (
              <Etiqueta key={e}>
                <IconeEquipamento nome={e} /> {e}
              </Etiqueta>
            ))}
            {item.extra && <Etiqueta className="text-roxo-claro">adicionado hoje</Etiqueta>}
          </div>
          {!aberto && completo && (
            <p className="mt-3 text-[16px] text-texto-2">
              {resumoSeries(feitasOrdenadas)}
              {diferenca !== 0 && (
                <span className={cx('ml-1 font-bold underline', diferenca > 0 ? 'text-sucesso' : 'text-alerta-texto')}>
                  · {sinal(diferenca)} kg desde a última vez
                </span>
              )}
            </p>
          )}
          {!aberto && !completo && (
            <>
              {sugestao?.subir && <p className="mt-2 text-[15px] font-bold text-sucesso">Subir para {num(sugestao.carga)} kg hoje</p>}
              {!trocado && ex.alternativas.length > 0 && (
                <>
                  <button onClick={(e) => { e.stopPropagation(); onTrocar() }} className="mt-3 min-h-[44px] rounded-full border border-borda-forte px-4 text-[15px] font-bold">
                    Equipamento ocupado? Trocar
                  </button>
                </>
              )}
              {trocado && original && <p className="mt-2 text-[15px] text-texto-2">No lugar de: {original.nome.toLowerCase()}</p>}
            </>
          )}
        </div>
      </div>

      {aberto && (
        <div className="mt-3">
          <div className="grid grid-cols-[40px_1fr_1fr_44px] items-center gap-x-3 gap-y-2">
            <span className="text-[13px] font-bold text-texto-2">SÉRIE</span>
            <span className="text-[13px] font-bold text-texto-2">KG</span>
            <span className="text-[13px] font-bold text-texto-2">REPS</span>
            <span />
            {numeros.map((n) => {
              const feita = !!doNumero(n)?.feita
              const v = valores[n] ?? { kg: '', reps: '' }
              const campo = cx(
                'h-14 w-full rounded-xl border bg-transparent text-center text-[22px] font-bold outline-none placeholder:font-normal placeholder:text-white/30 focus:border-2 focus:border-roxo',
                feita ? 'border-borda-forte bg-roxo-fundo' : 'border-borda-forte',
              )
              return (
                <div key={n} className="contents">
                  <span className="text-center text-[18px] font-bold">{n}</span>
                  <input
                    className={campo}
                    inputMode="decimal"
                    aria-label={`Série ${n}, carga em kg`}
                    placeholder={phKg(n)}
                    value={v.kg}
                    onChange={(e) => setValores((o) => ({ ...o, [n]: { ...v, kg: e.target.value } }))}
                    onBlur={() => salvarCampo(n)}
                  />
                  <input
                    className={campo}
                    inputMode="numeric"
                    aria-label={`Série ${n}, repetições`}
                    placeholder={phReps(n)}
                    value={v.reps}
                    onChange={(e) => setValores((o) => ({ ...o, [n]: { ...v, reps: e.target.value } }))}
                    onBlur={() => salvarCampo(n)}
                  />
                  <Caixa marcada={feita} onChange={(f) => marcarSerie(n, f)} rotulo={`Série ${n} feita`} />
                </div>
              )
            })}
          </div>
          {descanso && <Descanso ate={descanso} onFim={onFimDescanso} />}
          {sugestao?.subir && (
            <p className="mt-3 rounded-xl bg-sucesso-fundo px-3 py-2 text-[15px] font-bold text-sucesso">
              Você fez 12 nas {item.series} séries da última vez: suba para {num(sugestao.carga)} kg.
            </p>
          )}
          {ultima.length > 0 && <p className="mt-3 text-[16px] text-texto-2">Última vez: {resumoSeries(ultima)}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            {!trocado && ex.alternativas.length > 0 && (
              <button onClick={onTrocar} className="min-h-[44px] rounded-full border border-borda-forte px-4 text-[15px] font-bold">
                <ArrowLeftRight className="mr-1 inline size-4" /> Equipamento ocupado? Trocar
              </button>
            )}
            {trocado && (
              <button onClick={onTrocar} className="min-h-[44px] rounded-full border border-borda-forte px-4 text-[15px] font-bold">
                Voltar para {original?.nome.toLowerCase()}
              </button>
            )}
            {onRemover && (
              <button onClick={onRemover} className="min-h-[44px] rounded-full px-4 text-[15px] font-bold text-alerta-texto">
                <X className="mr-1 inline size-4" /> Remover
              </button>
            )}
          </div>
        </div>
      )}
    </Card>
  )
}

const TIPOS: { id: TipoEsteira; rotulo: string }[] = [
  { id: 'caminhada', rotulo: 'Caminhada' },
  { id: 'alternado', rotulo: 'Alternado' },
  { id: 'trote', rotulo: 'Trote' },
]

function CardEsteira({ sessao, esteira, mes, onSalvar }: { sessao: Sessao; esteira: Esteira | null; mes: number; onSalvar: (e: Omit<Esteira, 'id'>) => void }) {
  const padrao = ESTEIRA_DO_MES[mes]
  const [min, setMin] = useState(String(esteira?.minutos ?? MINUTOS_ESTEIRA))
  const [vel, setVel] = useState(num(esteira?.velocidade_kmh ?? padrao.velocidade))
  const [incl, setIncl] = useState(num(esteira?.inclinacao_pct ?? padrao.inclinacao))
  const [tipo, setTipo] = useState<TipoEsteira>(esteira?.tipo ?? padrao.tipo)
  const feita = esteira?.feita ?? false

  const salvar = (mudar: Partial<Omit<Esteira, 'id'>> = {}) =>
    onSalvar({
      sessao_id: sessao.id,
      minutos: lerNumero(min),
      velocidade_kmh: lerNumero(vel),
      inclinacao_pct: lerNumero(incl.replace('%', '')),
      tipo,
      feita,
      ...mudar,
    })
  const salvarSeExiste = () => esteira && salvar()
  const campo = 'h-16 w-full rounded-2xl border border-borda-forte bg-transparent text-center text-[26px] font-extrabold outline-none focus:border-roxo'
  return (
    <Card>
      <div className="flex items-center gap-1">
        <Caixa marcada={feita} onChange={(v) => salvar({ feita: v })} rotulo="Esteira feita" className="-ml-2" />
        <h3 className="flex-1 text-[19px] font-bold">Esteira</h3>
        <span className="flex items-center gap-1 rounded-full bg-alerta-fundo px-3 py-1 text-[15px] font-bold text-alerta-texto">
          <Footprints className="size-4" /> Mês {mes}
        </span>
      </div>
      <p className="mb-3 mt-1 text-[14px] text-texto-2">{padrao.descricao}</p>
      <div className="grid grid-cols-3 gap-2">
        {[
          ['TEMPO (MIN)', min, setMin, 'numeric'],
          ['KM/H', vel, setVel, 'decimal'],
          ['INCLINAÇÃO %', incl, setIncl, 'decimal'],
        ].map(([rotulo, valor, set, modo]) => (
          <label key={rotulo as string} className="block">
            <span className="mb-1.5 block text-[12px] font-bold text-texto-2">{rotulo as string}</span>
            <input
              className={campo}
              inputMode={modo as 'numeric'}
              value={valor as string}
              onChange={(e) => (set as (v: string) => void)(e.target.value)}
              onBlur={salvarSeExiste}
            />
          </label>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-3 rounded-2xl bg-white/[0.06] p-1">
        {TIPOS.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setTipo(t.id)
              if (esteira) salvar({ tipo: t.id })
            }}
            className={cx('min-h-[48px] rounded-xl text-[16px]', tipo === t.id ? 'bg-black font-bold text-white' : 'text-texto-2')}
          >
            {t.rotulo}
          </button>
        ))}
      </div>
    </Card>
  )
}

function FolhaTrocar({
  item,
  sessao,
  porId,
  onFechar,
  onEscolher,
}: {
  item: ItemSessao | null
  sessao: Sessao
  porId: Map<string, Exercicio>
  onFechar: () => void
  onEscolher: (trocas: Record<string, string>) => void
}) {
  if (!item) return null
  const original = porId.get(item.original)
  const trocado = item.exercicioId !== item.original
  const alternativas = (original?.alternativas ?? []).map((id) => porId.get(id)).filter(Boolean) as Exercicio[]
  const semTroca = () => {
    const t = { ...sessao.trocas }
    delete t[item.original]
    return t
  }
  return (
    <Folha aberta onFechar={onFechar} titulo="Trocar exercício" subtitulo={`No lugar de ${original?.nome.toLowerCase()} só neste treino`}>
      <div className="space-y-2">
        {trocado && original && (
          <button onClick={() => onEscolher(semTroca())} className="flex min-h-[56px] w-full items-center gap-3 rounded-2xl border border-roxo bg-roxo-fundo px-4 text-left">
            <Check className="size-5 text-roxo-claro" /> Voltar para {original.nome}
          </button>
        )}
        {alternativas.map((a) => (
          <button
            key={a.id}
            onClick={() => onEscolher({ ...sessao.trocas, [item.original]: a.id })}
            className={cx('w-full rounded-2xl border px-4 py-3 text-left', a.id === item.exercicioId ? 'border-roxo bg-roxo-fundo' : 'border-borda-forte')}
          >
            <span className="block text-[17px] font-bold">{a.nome}</span>
            <span className="text-[14px] text-texto-2">{a.equipamentos.join(' · ')}</span>
          </button>
        ))}
        {!alternativas.length && <p className="text-texto-2">Sem alternativas cadastradas para este exercício.</p>}
      </div>
    </Folha>
  )
}

function FolhaAdicionar({ aberta, lista, onFechar, onEscolher }: { aberta: boolean; lista: Exercicio[]; onFechar: () => void; onEscolher: (id: string) => void }) {
  const [busca, setBusca] = useState('')
  const filtrados = lista.filter((e) => e.nome.toLowerCase().includes(busca.toLowerCase()))
  return (
    <Folha aberta={aberta} onFechar={onFechar} titulo="Adicionar exercício" subtitulo="Só para este treino. Para sempre, use Editar rotina.">
      <input
        className="mb-3 h-12 w-full rounded-2xl border border-borda-forte bg-transparent px-4 outline-none focus:border-roxo"
        placeholder="Buscar"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
      />
      <div className="space-y-2">
        {filtrados.map((e) => (
          <button key={e.id} onClick={() => onEscolher(e.id)} className="w-full rounded-2xl border border-borda-forte px-4 py-3 text-left">
            <span className="block text-[17px] font-bold">{e.nome}</span>
            <span className="text-[14px] text-texto-2">{[e.grupo, ...e.equipamentos].filter(Boolean).join(' · ')}</span>
          </button>
        ))}
      </div>
    </Folha>
  )
}
