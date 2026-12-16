import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, LogOut, Ruler } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { useExercicios, useRotina, useSemana } from '@/hooks/useTreino'
import { useCorridas, useMedidas, usePressao } from '@/hooks/useDados'
import { usePerfilPronto } from '@/hooks/usePerfil'
import { supabase } from '@/lib/supabase'
import { Barra, Card, Folha, Botao, cx } from '@/components/ui'
import { DIAS_CURTOS, DIAS_LETRA, addDias, dataExtensa, ddmm, diaSemana, diffDias, hhmm, hojeISO, isoDe, saudacao, segundaDa } from '@/lib/datas'
import { num } from '@/lib/numeros'
import { fmtPar, media } from '@/lib/pressao'
import { equipamentoCurto, progressoSessao } from '@/lib/treino'
import { MINUTOS_ESTEIRA, PLANO_CORRIDA, planoComecou, semanaCorrida } from '@/lib/plano'
import type { Sessao } from '@/lib/tipos'

export default function Inicio() {
  const hoje = hojeISO()
  const segunda = segundaDa(hoje)
  const perfil = usePerfilPronto()
  const nav = useNavigate()
  const qc = useQueryClient()
  const semana = useSemana(segunda)
  const rotina = useRotina()
  const exercicios = useExercicios()
  const pressao = usePressao()
  const medidas = useMedidas()
  const corridas = useCorridas()
  const [menu, setMenu] = useState(false)

  const dados = semana.data
  const rotinas = rotina.data?.porId
  const sessoes = (dados?.sessoes ?? []).filter((s) => diffDias(s.data, segunda) >= 0 && diffDias(s.data, addDias(segunda, 6)) <= 0)
  const deHoje = sessoes.filter((s) => s.data === hoje && s.status !== 'pulado')
  const atual = deHoje.find((s) => s.status !== 'feito') ?? deHoje[0]
  const proxima = sessoes.find((s) => diffDias(s.data, hoje) > 0 && (s.status === 'planejado' || s.status === 'movido'))

  const ultimos7 = (pressao.data ?? []).filter((p) => diffDias(hoje, isoDe(p.medido_em)) < 7)
  const media7 = media(ultimos7)
  const ultimaMedida = medidas.data?.find((m) => m.peso_kg != null)

  const total = sessoes.filter((s) => s.status !== 'pulado' && !s.juntado_com).length
  const feitos = sessoes.filter((s) => s.status === 'feito').length
  const minEsteira = dados?.esteiras.filter((e) => e.feita).reduce((t, e) => t + (Number(e.minutos) || 0), 0) ?? 0

  async function sair() {
    await supabase.auth.signOut()
    qc.clear()
  }

  return (
    <>
      <header className="flex items-start justify-between gap-3 pb-5 pt-seguro">
        <div>
          <p className="text-[17px] text-texto-2">{dataExtensa(hoje)}</p>
          <h1 className="text-[30px] font-extrabold leading-tight">
            {saudacao()}
            {perfil.nome ? `, ${perfil.nome}` : ''}
          </h1>
        </div>
        <button aria-label="Menu" onClick={() => setMenu(true)} className="grid size-14 shrink-0 place-items-center rounded-full bg-degrade text-[22px] font-extrabold">
          {(perfil.nome || '?').slice(0, 1).toUpperCase()}
        </button>
      </header>

      <div className="space-y-4">
        {atual && rotinas ? (
          treinoHoje(atual)
        ) : diaSemana(hoje) === 7 ? (
          <CardDestaque
            rotulo={`Hoje · ${hhmm(perfil.horario_corrida)}`}
            titulo={planoComecou(perfil.inicio_plano, hoje) ? `Corrida · semana ${semanaCorrida(perfil.inicio_plano, hoje)}` : 'Corrida · prévia'}
            texto={PLANO_CORRIDA[semanaCorrida(perfil.inicio_plano, hoje) - 1].detalhe}
            botao={corridas.data?.some((c) => c.data === hoje) ? 'Corrida registrada ✓' : 'Registrar corrida'}
            onBotao={() => nav('/treino')}
          />
        ) : (
          <CardDestaque
            rotulo="Hoje"
            titulo="Dia de descanso"
            texto={proxima && rotinas ? `Próximo: ${rotinas.get(proxima.rotina_id)?.nome_treino}, ${DIAS_CURTOS[diaSemana(proxima.data)].toLowerCase()} às ${hhmm(proxima.horario)}` : 'Aproveite para fazer a mobilidade.'}
            botao="Ver semana"
            onBotao={() => nav('/treino')}
          />
        )}

        <Card className="!p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[19px] font-bold">Esta semana</h2>
            <Link to="/treino" className="text-[17px] font-bold text-roxo-claro underline">
              Ver semana
            </Link>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center">
            {Array.from({ length: 7 }, (_, i) => addDias(segunda, i)).map((dia) => (
              <div key={dia} className="flex flex-col items-center gap-2">
                <span className={cx('text-[15px] font-bold', dia === hoje ? 'text-white' : 'text-texto-2')}>{DIAS_LETRA[diaSemana(dia)]}</span>
                <Bolinha dia={dia} hoje={hoje} sessoes={sessoes} corridaFeita={!!corridas.data?.some((c) => c.data === dia)} />
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-between text-[16px] text-texto-2">
            <span>
              {feitos} de {total} treinos
            </span>
            <span>
              Esteira: {minEsteira} de {total * MINUTOS_ESTEIRA} min
            </span>
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-3">
          <Card className="!p-5">
            <p className="text-[16px] font-bold text-texto-2">Pressão · 7 dias</p>
            <p className="my-1 text-[30px] font-extrabold">{fmtPar(media7)}</p>
            <Link to="/pressao" className="text-[16px] font-bold text-sucesso">
              + Registrar medição
            </Link>
          </Card>
          <Card className="!p-5">
            <p className="text-[16px] font-bold text-texto-2">Peso{ultimaMedida ? ` · ${ddmm(ultimaMedida.data)}` : ''}</p>
            <p className="my-1 text-[30px] font-extrabold">{ultimaMedida ? `${num(ultimaMedida.peso_kg)} kg` : '—'}</p>
            <Link to="/medidas" className="text-[16px] font-bold text-sucesso">
              + Peso e medidas
            </Link>
          </Card>
        </div>
      </div>

      <Folha aberta={menu} onFechar={() => setMenu(false)} titulo={perfil.nome || 'Menu'}>
        <div className="space-y-2">
          <Botao variante="secundario" className="w-full !justify-start" onClick={() => nav('/medidas')}>
            <Ruler className="size-5" /> Peso e medidas
          </Botao>
          <Botao variante="perigo" className="w-full !justify-start" onClick={sair}>
            <LogOut className="size-5" /> Sair
          </Botao>
        </div>
      </Folha>
    </>
  )

  function treinoHoje(sessao: Sessao) {
    const r = rotinas?.get(sessao.rotina_id)
    const prog = dados ? progressoSessao(sessao, r, dados.series, dados.esteiras.find((e) => e.sessao_id === sessao.id)) : { feitos: 0, total: 1 }
    const equipamentos = [
      ...new Set(
        (r?.rotina_exercicios ?? []).flatMap((re) => exercicios.data?.porId.get(sessao.trocas[re.exercicio_id] ?? re.exercicio_id)?.equipamentos.map(equipamentoCurto) ?? []),
      ),
    ].slice(0, 3)
    const feito = sessao.status === 'feito'
    return (
      <div className="rounded-[28px] bg-degrade-diag p-6">
        <div className="flex items-center justify-between">
          <p className="text-[15px] font-bold uppercase tracking-[0.12em] text-white/60">Treino de hoje · {hhmm(sessao.horario)}</p>
          {!feito && (
            <button onClick={() => nav('/treino')} className="min-h-[44px] text-[17px] text-white/70 underline">
              Remarcar
            </button>
          )}
        </div>
        <h2 className="mb-4 mt-1 text-[36px] font-extrabold leading-tight">{r?.nome_treino}</h2>
        <div className="mb-5 flex flex-wrap gap-2">
          {[...equipamentos, `Esteira ${MINUTOS_ESTEIRA} min`].map((e) => (
            <span key={e} className="rounded-full bg-white/15 px-4 py-1.5 text-[16px]">
              {e}
            </span>
          ))}
        </div>
        <Barra valor={prog.feitos / prog.total} cor="bg-roxo-claro" fundo="bg-white/20" className="mb-5" />
        <Botao variante="branco" className="w-full !min-h-[60px] !text-[20px]" onClick={() => nav(`/treino/sessao/${sessao.id}`)}>
          {feito ? (
            <>
              <Check className="size-5" /> Treino feito · ver resumo
            </>
          ) : sessao.inicio ? (
            `Continuar treino · ${prog.feitos} de ${prog.total}`
          ) : (
            'Começar treino'
          )}
        </Botao>
      </div>
    )
  }
}

function CardDestaque({ rotulo, titulo, texto, botao, onBotao }: { rotulo: string; titulo: string; texto: string; botao: string; onBotao: () => void }) {
  return (
    <div className="rounded-[28px] bg-degrade-diag p-6">
      <p className="text-[15px] font-bold uppercase tracking-[0.12em] text-white/60">{rotulo}</p>
      <h2 className="mt-1 text-[32px] font-extrabold leading-tight">{titulo}</h2>
      <p className="mb-5 mt-1 text-[17px] text-white/80">{texto}</p>
      <Botao variante="branco" className="w-full" onClick={onBotao}>
        {botao}
      </Botao>
    </div>
  )
}

function Bolinha({ dia, hoje, sessoes, corridaFeita }: { dia: string; hoje: string; sessoes: Sessao[]; corridaFeita: boolean }) {
  const doDia = sessoes.filter((s) => s.data === dia && s.status !== 'pulado')
  const movidoDaqui = sessoes.some((s) => s.movido_de === dia && s.data !== dia)
  const base = 'grid size-11 place-items-center rounded-full'
  if (doDia.length && doDia.every((s) => s.status === 'feito'))
    return (
      <span className={cx(base, 'bg-roxo')} aria-label="feito">
        <Check className="size-5" strokeWidth={3} />
      </span>
    )
  if (dia === hoje) return <span className={cx(base, 'border-[3px] border-roxo-claro')} aria-label="hoje" />
  if (diaSemana(dia) === 7)
    return corridaFeita ? (
      <span className={cx(base, 'bg-alerta')} aria-label="corrida feita">
        <Check className="size-5" strokeWidth={3} />
      </span>
    ) : (
      <span className={cx(base, 'bg-[#2a1414]')} aria-label="corrida" />
    )
  if (!doDia.length && movidoDaqui) return <span className={cx(base, 'border-2 border-dashed border-white/30')} aria-label="movido" />
  if (!doDia.length) return <span className={cx(base, 'bg-white/[0.04]')} aria-label="livre" />
  return <span className={cx(base, 'bg-white/10')} aria-label="pendente" />
}
