import { useMemo, useRef, useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Phone, Trash2, TriangleAlert } from 'lucide-react'
import { useApagarPressao, usePressao, useSalvarPressao } from '@/hooks/useDados'
import { usePerfilPronto } from '@/hooks/usePerfil'
import { Botao, Card, Carregando, Chip, Erro, Selo } from '@/components/ui'
import { ddmm, diaRelativo, diffDias, hojeISO, horaDe, instanteFortaleza, isoDe } from '@/lib/datas'
import { ETIQUETAS, NIVEIS, ROTULO_APARELHO, classificar, ehCrise, fmtCurto, fmtPar, lerPressao, media, rotuloEtiqueta } from '@/lib/pressao'
import type { Aparelho, Pressao } from '@/lib/tipos'

const COR_MAX = '#F87171'
const COR_MIN = '#793AEC'

export default function PressaoPagina() {
  const hoje = hojeISO()
  const perfil = usePerfilPronto()
  const lista = usePressao()
  const salvar = useSalvarPressao()
  const apagar = useApagarPressao()

  const [max, setMax] = useState('')
  const [min, setMin] = useState('')
  const [aparelho, setAparelho] = useState<Aparelho | null>('pulso')
  const [etiquetas, setEtiquetas] = useState<string[]>([])
  const [outroHorario, setOutroHorario] = useState(false)
  const [quando, setQuando] = useState({ data: hoje, hora: horaDe() })
  const [erro, setErro] = useState<string | null>(null)
  const [salva, setSalva] = useState<Pressao | null>(null)
  const [verTodas, setVerTodas] = useState(false)
  const [aberta, setAberta] = useState<string | null>(null)
  const refMin = useRef<HTMLInputElement>(null)

  const medicoes = lista.data ?? []
  const media7 = media(medicoes.filter((p) => diffDias(hoje, isoDe(p.medido_em)) < 7))
  const mediaGeral = media(medicoes)
  const criseRecente = medicoes.find((p) => ehCrise(p.sistolica, p.diastolica) && Date.now() - new Date(p.medido_em).getTime() < 24 * 3600_000)
  const alertaCrise = salva && ehCrise(salva.sistolica, salva.diastolica) ? salva : criseRecente

  function registrar() {
    setErro(null)
    const r = lerPressao(max, min)
    if ('erro' in r) return setErro(r.erro)
    const etq = ehCrise(r.sistolica, r.diastolica) && !etiquetas.includes('crise') ? [...etiquetas, 'crise'] : etiquetas
    salvar.mutate(
      {
        ...r,
        medido_em: outroHorario ? new Date(instanteFortaleza(quando.data, quando.hora)).toISOString() : new Date().toISOString(),
        aparelho: aparelho ?? 'nao_informado',
        etiquetas: etq,
        observacao: null,
      },
      {
        onSuccess: (p) => {
          setSalva(p)
          setMax('')
          setMin('')
          setEtiquetas([])
          setOutroHorario(false)
        },
        onError: (e) => setErro(e.message),
      },
    )
  }

  const alternarEtiqueta = (id: string) => setEtiquetas((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]))
  const campo =
    'h-[76px] w-full min-w-0 rounded-2xl border border-borda-forte bg-transparent text-center text-[38px] font-extrabold outline-none placeholder:text-white/20 focus:border-2 focus:border-roxo focus:bg-roxo-fundo'

  return (
    <>
      <header className="flex items-baseline justify-between pb-4 pt-seguro">
        <h1 className="text-[30px] font-extrabold">Pressão</h1>
        <p className="text-[17px] text-texto-2">
          média 7 dias <b className="text-white">{fmtPar(media7)}</b>
        </p>
      </header>

      <div className="space-y-4">
        {alertaCrise && (
          <div role="alert" className="rounded-[20px] border-2 border-alerta bg-alerta-fundo p-4">
            <p className="flex items-center gap-2 text-[19px] font-extrabold text-alerta-texto">
              <TriangleAlert className="size-6" /> Pressão muito alta: {alertaCrise.sistolica}/{alertaCrise.diastolica ?? '—'}
            </p>
            <p className="mt-1 text-[16px] text-white">
              A partir de 180/110 é crise hipertensiva. Sente-se, respire devagar e meça de novo em 5 minutos. Se continuar alta ou se tiver dor no peito,
              falta de ar, dor de cabeça forte, visão turva ou fraqueza, procure atendimento agora.
            </p>
            <a href="tel:192" className="mt-3 flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-alerta text-[18px] font-extrabold text-black">
              <Phone className="size-5" /> Ligar para o SAMU 192
            </a>
          </div>
        )}

        <Card className="!p-5">
          <div className="flex items-center gap-2">
            <input
              className={campo}
              inputMode="decimal"
              aria-label="Máxima"
              placeholder="12"
              value={max}
              onChange={(e) => {
                const v = e.target.value
                if (v.includes('/')) {
                  const [a, b = ''] = v.split('/')
                  setMax(a)
                  setMin(b)
                  refMin.current?.focus()
                } else setMax(v)
              }}
              onKeyDown={(e) => e.key === 'Enter' && refMin.current?.focus()}
            />
            <span className="text-[34px] font-bold text-white/30">/</span>
            <input
              ref={refMin}
              className={campo}
              inputMode="decimal"
              aria-label="Mínima"
              placeholder="8"
              value={min}
              onChange={(e) => setMin(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && registrar()}
            />
            <Botao className="!h-[76px] shrink-0 !rounded-2xl !px-5 !text-[20px]" onClick={registrar} carregando={salvar.isPending}>
              Salvar
            </Botao>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Chip ativo={aparelho === 'pulso'} onClick={() => setAparelho(aparelho === 'pulso' ? null : 'pulso')}>
              Pulso
            </Chip>
            <Chip ativo={aparelho === 'braco'} onClick={() => setAparelho(aparelho === 'braco' ? null : 'braco')}>
              Braço
            </Chip>
            <span className="mx-1 h-8 w-px bg-borda-forte" />
            {ETIQUETAS.map((e) => (
              <Chip key={e.id} tom={e.id === 'crise' ? 'alerta' : 'roxo'} ativo={etiquetas.includes(e.id)} onClick={() => alternarEtiqueta(e.id)}>
                {e.rotulo}
              </Chip>
            ))}
          </div>
          <button className="mt-3 min-h-[44px] text-[15px] text-roxo-claro" onClick={() => setOutroHorario(!outroHorario)}>
            {outroHorario ? 'Usar agora' : 'Medi em outro horário'}
          </button>
          {outroHorario && (
            <div className="mt-2 grid grid-cols-2 gap-2">
              <input
                type="date"
                max={hoje}
                className="h-12 rounded-2xl border border-borda-forte bg-transparent px-3 outline-none"
                value={quando.data}
                onChange={(e) => setQuando({ ...quando, data: e.target.value })}
              />
              <input
                type="time"
                className="h-12 rounded-2xl border border-borda-forte bg-transparent px-3 outline-none"
                value={quando.hora}
                onChange={(e) => setQuando({ ...quando, hora: e.target.value })}
              />
            </div>
          )}
          <p className="mt-2 text-[14px] text-texto-2">Aceita 12/8 ou 120/80. A mínima é opcional.</p>
          {erro && <p className="mt-2 text-[15px] font-bold text-alerta-texto">{erro}</p>}
          {salva && !erro && (
            <p className="mt-2 text-[15px] text-sucesso">
              Salvo: {salva.sistolica}/{salva.diastolica ?? '—'} · {NIVEIS[classificar(salva.sistolica, salva.diastolica)].rotulo}
            </p>
          )}
        </Card>

        <Erro erro={lista.error} />
        {lista.isPending ? (
          <Carregando />
        ) : (
          <>
            <Grafico medicoes={medicoes} hoje={hoje} />

            <div className="grid grid-cols-3 gap-3">
              <Media rotulo="7 dias" valor={fmtPar(media7)} />
              <Media rotulo="Geral" valor={fmtPar(mediaGeral)} />
              <Media rotulo="MAPA 24 h" valor={perfil.mapa_24h} detalhe={`acordado ${perfil.mapa_acordado} · dormindo ${perfil.mapa_dormindo}`} />
            </div>

            <Card className="!py-1">
              {medicoes.length === 0 && <p className="py-4 text-texto-2">Nenhuma medição ainda.</p>}
              {(verTodas ? medicoes : medicoes.slice(0, 8)).map((p) => {
                const nivel = NIVEIS[classificar(p.sistolica, p.diastolica)]
                return (
                  <div key={p.id} className="border-b border-borda last:border-0">
                    <button className="flex min-h-[64px] w-full items-center gap-3 text-left" onClick={() => setAberta(aberta === p.id ? null : p.id)}>
                      <span className="w-14 shrink-0 text-[19px] font-bold">{fmtCurto(p.sistolica, p.diastolica)}</span>
                      <span className="min-w-0 flex-1 truncate text-[16px] text-texto-2">
                        {diaRelativo(isoDe(p.medido_em), hoje)}, {horaDe(p.medido_em)} · {ROTULO_APARELHO[p.aparelho]}
                        {p.etiquetas.length > 0 && ` · ${p.etiquetas.map(rotuloEtiqueta).join(', ')}`}
                      </span>
                      <Selo tom={nivel.tom}>{nivel.rotulo}</Selo>
                    </button>
                    {aberta === p.id && (
                      <div className="flex items-center justify-between gap-3 pb-3">
                        <p className="text-[15px] text-texto-2">
                          {p.sistolica}/{p.diastolica ?? '—'} mmHg{p.observacao ? ` · ${p.observacao}` : ''}
                        </p>
                        <button
                          className="flex min-h-[44px] items-center gap-1 rounded-full bg-alerta-fundo px-4 text-[15px] font-bold text-alerta-texto"
                          onClick={() => confirm('Apagar esta medição?') && apagar.mutate(p.id)}
                        >
                          <Trash2 className="size-4" /> Apagar
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
              {medicoes.length > 8 && (
                <button className="min-h-[52px] w-full text-[16px] font-bold text-roxo-claro" onClick={() => setVerTodas(!verTodas)}>
                  {verTodas ? 'Mostrar menos' : `Ver todas (${medicoes.length})`}
                </button>
              )}
            </Card>
            <p className="pb-2 text-center text-[14px] text-texto-2">Classificação pela Diretriz Brasileira de Hipertensão 2020. Não substitui a consulta.</p>
          </>
        )}
      </div>
    </>
  )
}

function Media({ rotulo, valor, detalhe }: { rotulo: string; valor: string; detalhe?: string }) {
  return (
    <Card className="!px-3 !py-3">
      <p className="text-[15px] font-bold text-texto-2">{rotulo}</p>
      <p className="text-[24px] font-extrabold leading-tight">{valor}</p>
      {detalhe && <p className="mt-0.5 text-[11px] leading-tight text-texto-2">{detalhe}</p>}
    </Card>
  )
}

type Ponto = { i: number; rotulo: string; dia: string; hora: string; max: number; min: number | null }

function Grafico({ medicoes, hoje }: { medicoes: Pressao[]; hoje: string }) {
  const pontos: Ponto[] = useMemo(
    () =>
      medicoes
        .filter((p) => diffDias(hoje, isoDe(p.medido_em)) < 30)
        .slice()
        .reverse()
        .map((p, i) => ({ i, rotulo: ddmm(isoDe(p.medido_em)), dia: isoDe(p.medido_em), hora: horaDe(p.medido_em), max: p.sistolica, min: p.diastolica })),
    [medicoes, hoje],
  )
  const [tabela, setTabela] = useState(false)
  if (!pontos.length) return null
  const valores = pontos.flatMap((p) => [p.max, p.min ?? p.max])
  const piso = Math.min(70, Math.floor(Math.min(...valores) / 10) * 10)
  const teto = Math.max(150, Math.ceil(Math.max(...valores) / 10) * 10)
  // Rótulos do eixo X: no máximo 4 datas
  const passo = Math.max(1, Math.ceil(pontos.length / 4))
  const ticks = pontos.filter((_, i) => i % passo === 0).map((p) => p.i)
  const ultimo = pontos[pontos.length - 1]

  return (
    <Card className="!p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[19px] font-bold">Últimos 30 dias</h2>
        <div className="flex items-center gap-3 text-[14px] text-texto-2">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: COR_MAX }} /> Máx.
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: COR_MIN }} /> Mín.
          </span>
          <span>- - meta</span>
        </div>
      </div>
      {tabela ? (
        <table className="w-full text-left text-[15px]">
          <thead className="text-texto-2">
            <tr>
              <th className="py-1 font-medium">Data</th>
              <th className="font-medium">Hora</th>
              <th className="font-medium">Máx.</th>
              <th className="font-medium">Mín.</th>
            </tr>
          </thead>
          <tbody>
            {pontos
              .slice()
              .reverse()
              .map((p) => (
                <tr key={p.i} className="border-t border-borda">
                  <td className="py-1.5">{p.rotulo}</td>
                  <td>{p.hora}</td>
                  <td>{p.max}</td>
                  <td>{p.min ?? '—'}</td>
                </tr>
              ))}
          </tbody>
        </table>
      ) : (
        <div className="h-[220px]" role="img" aria-label={`Gráfico das últimas ${pontos.length} medições. Última: ${ultimo.max}/${ultimo.min ?? '—'}.`}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={pontos} margin={{ top: 8, right: 28, bottom: 0, left: -18 }}>
              <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.08)" />
              <XAxis
                dataKey="i"
                type="number"
                domain={[0, pontos.length - 1]}
                ticks={ticks}
                tickFormatter={(i: number) => pontos[i]?.rotulo ?? ''}
                tick={{ fill: '#BDC1C6', fontSize: 13 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis domain={[piso, teto]} tickCount={4} tick={{ fill: '#BDC1C6', fontSize: 13 }} axisLine={false} tickLine={false} />
              <ReferenceLine y={120} stroke="rgba(255,255,255,0.35)" strokeDasharray="5 5" />
              <ReferenceLine y={80} stroke="rgba(255,255,255,0.35)" strokeDasharray="5 5" />
              <Tooltip
                cursor={{ stroke: 'rgba(255,255,255,0.3)' }}
                contentStyle={{ background: '#1c1c22', border: '1px solid rgba(255,255,255,0.16)', borderRadius: 12, color: '#fff' }}
                labelFormatter={(i) => {
                  const p = pontos[Number(i)]
                  return p ? `${p.rotulo} · ${p.hora}` : ''
                }}
                formatter={(v, nome) => [`${v ?? '—'} mmHg`, nome === 'max' ? 'Máxima' : 'Mínima']}
                itemStyle={{ color: '#fff' }}
              />
              <Line type="linear" dataKey="max" stroke={COR_MAX} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: '#121216', strokeWidth: 2 }} isAnimationActive={false} label={rotuloUltimo(pontos.length)} />
              <Line type="linear" dataKey="min" stroke={COR_MIN} strokeWidth={2} dot={false} connectNulls activeDot={{ r: 5, stroke: '#121216', strokeWidth: 2 }} isAnimationActive={false} label={rotuloUltimo(pontos.length)} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <button className="mt-2 min-h-[40px] text-[14px] text-roxo-claro" onClick={() => setTabela(!tabela)}>
        {tabela ? 'Ver gráfico' : 'Ver como tabela'}
      </button>
    </Card>
  )
}

/** Rótulo de valor só no último ponto de cada linha (rótulos seletivos). */
function rotuloUltimo(total: number) {
  return function Rotulo(props: { x?: unknown; y?: unknown; value?: unknown; index?: number }) {
    if (props.index !== total - 1 || props.value == null) return null
    return (
      <text x={Number(props.x) + 6} y={Number(props.y) + 4} fill="#ffffff" fontSize={12} fontWeight={700}>
        {String(props.value)}
      </text>
    )
  }
}

