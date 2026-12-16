import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useExercicios, useHistoricoSeries, useRotina, type SerieHistorico } from '@/hooks/useTreino'
import { Cabecalho, Card, Carregando, Chip, Erro, Selo } from '@/components/ui'
import { ddmm, diffDias, hojeISO } from '@/lib/datas'
import { num, sinal } from '@/lib/numeros'
import { sugestaoProxima } from '@/lib/treino'

type Sessao = { sessao: string; data: string; carga: number; reps: number; volume: number; series: SerieHistorico[] }

/** Agrupa por sessão: maior carga, repetições nessa carga e volume (carga × repetições). */
function porSessao(hist: SerieHistorico[]): Sessao[] {
  const m = new Map<string, SerieHistorico[]>()
  for (const s of hist) m.set(s.sessao_id, [...(m.get(s.sessao_id) ?? []), s])
  return [...m.entries()]
    .map(([sessao, series]) => {
      const carga = Math.max(...series.map((s) => s.carga_kg ?? 0))
      const reps = Math.max(...series.filter((s) => (s.carga_kg ?? 0) === carga).map((s) => s.reps ?? 0))
      const volume = series.reduce((t, s) => t + (s.carga_kg ?? 0) * (s.reps ?? 0), 0)
      return { sessao, data: series[0].data, carga, reps, volume, series }
    })
    .sort((a, b) => (a.data < b.data ? -1 : 1))
}

const nomeCurto = (n: string) => n.replace(/ com halteres| na polia| na máquina| \(máquina\)/i, '')

export default function Cargas() {
  const hoje = hojeISO()
  const [params, setParams] = useSearchParams()
  const hist = useHistoricoSeries()
  const exQ = useExercicios()
  const rotina = useRotina()

  const ordem = useMemo(() => {
    const ids = (rotina.data?.lista ?? []).flatMap((r) => [...r.rotina_exercicios].sort((a, b) => a.ordem - b.ordem).map((re) => re.exercicio_id))
    return [...new Set([...ids, ...(exQ.data?.lista.map((e) => e.id) ?? [])])]
  }, [rotina.data, exQ.data])

  const comHistorico = ordem.filter((id) => hist.data?.some((s) => s.exercicio_id === id && s.carga_kg != null))
  const selecionado = params.get('ex') && comHistorico.includes(params.get('ex')!) ? params.get('ex')! : comHistorico[0]

  const recordes = useMemo(() => {
    if (!hist.data || !exQ.data) return []
    return comHistorico
      .map((id) => {
        const sess = porSessao(hist.data.filter((s) => s.exercicio_id === id))
        const max = Math.max(...sess.map((s) => s.carga))
        const quando = sess.find((s) => s.carga === max)!.data
        return { id, nome: exQ.data.porId.get(id)?.nome ?? '', carga: max, data: quando }
      })
      .sort((a, b) => (a.data < b.data ? 1 : -1))
      .slice(0, 6)
  }, [hist.data, exQ.data, comHistorico])

  if (hist.error || exQ.error) return <><Cabecalho titulo="Evolução das cargas" voltar="/treino" /><Erro erro={hist.error ?? exQ.error} /></>
  if (!hist.data || !exQ.data || !rotina.data) return <><Cabecalho titulo="Evolução das cargas" voltar="/treino" /><Carregando /></>

  if (!selecionado)
    return (
      <>
        <Cabecalho titulo="Evolução das cargas" voltar="/treino" />
        <Card>
          <p className="text-[17px] text-texto-2">Ainda não há séries registradas. Marque as séries no treino do dia e a evolução aparece aqui.</p>
        </Card>
      </>
    )

  const ex = exQ.data.porId.get(selecionado)!
  const sessoes = porSessao(hist.data.filter((s) => s.exercicio_id === selecionado && s.carga_kg != null))
  const recorde = sessoes.reduce((a, b) => (b.carga > a.carga || (b.carga === a.carga && b.reps > a.reps) ? b : a))
  const primeira = sessoes[0]
  const ultima = sessoes[sessoes.length - 1]
  const ganho = ultima.carga - primeira.carga
  const semanas = Math.max(1, Math.round(diffDias(ultima.data, primeira.data) / 7))
  const proxima = sugestaoProxima(ultima.series, ex)
  const pontos = sessoes.map((s, i) => ({ i, rotulo: ddmm(s.data), carga: s.carga, reps: s.reps, recorde: s.sessao === recorde.sessao }))
  const rotularTodos = pontos.length <= 6
  const cargas = pontos.map((p) => p.carga)
  const piso = Math.max(0, Math.floor((Math.min(...cargas) - 2) / 2) * 2)
  const teto = Math.ceil((Math.max(...cargas) + 2) / 2) * 2
  const passo = Math.max(1, Math.ceil(pontos.length / 5))

  return (
    <>
      <Cabecalho titulo="Evolução das cargas" voltar="/treino" />
      <div className="sem-barra -mx-5 mb-4 flex gap-2 overflow-x-auto px-5">
        {comHistorico.map((id) => (
          <Chip key={id} ativo={id === selecionado} className="shrink-0 whitespace-nowrap" onClick={() => setParams({ ex: id }, { replace: true })}>
            {nomeCurto(exQ.data.porId.get(id)?.nome ?? '')}
          </Chip>
        ))}
      </div>

      <div className="space-y-4">
        <Card className="!p-5">
          <p className="text-[17px] font-bold text-texto-2">{ex.nome}</p>
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <span className="text-[44px] font-extrabold leading-tight">{num(ultima.carga)} kg</span>
            {sessoes.length > 1 && ganho !== 0 && (
              <Selo tom={ganho > 0 ? 'sucesso' : 'alerta'}>
                {sinal(ganho)} kg em {semanas} {semanas === 1 ? 'semana' : 'semanas'}
              </Selo>
            )}
          </div>
          <div className="h-[220px]" role="img" aria-label={`Maior carga por treino de ${ex.nome}. Recorde ${num(recorde.carga)} kg em ${ddmm(recorde.data)}.`}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={pontos} margin={{ top: 28, right: 20, bottom: 0, left: -20 }}>
                <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.08)" />
                <XAxis
                  dataKey="i"
                  type="number"
                  domain={pontos.length === 1 ? [-1, 1] : [0, pontos.length - 1]}
                  ticks={pontos.filter((_, i) => i % passo === 0 || i === pontos.length - 1).map((p) => p.i)}
                  tickFormatter={(i: number) => pontos[i]?.rotulo ?? ''}
                  tick={{ fill: '#BDC1C6', fontSize: 13 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis domain={[piso, teto]} tickCount={4} allowDecimals={false} tick={{ fill: '#BDC1C6', fontSize: 13 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ stroke: 'rgba(255,255,255,0.3)' }}
                  contentStyle={{ background: '#1c1c22', border: '1px solid rgba(255,255,255,0.16)', borderRadius: 12 }}
                  labelFormatter={(i) => pontos[Number(i)]?.rotulo ?? ''}
                  formatter={(v, _n, item) => [`${num(Number(v))} kg × ${(item.payload as { reps: number }).reps}`, 'Maior carga']}
                  itemStyle={{ color: '#fff' }}
                />
                <Line
                  type="linear"
                  dataKey="carga"
                  stroke="#793AEC"
                  strokeWidth={2.5}
                  isAnimationActive={false}
                  dot={(p: { cx?: number; cy?: number; index?: number }) => {
                    const pt = pontos[p.index ?? 0]
                    return pt.recorde ? (
                      <circle key={p.index} cx={p.cx} cy={p.cy} r={8} fill="#F87171" stroke="#fff" strokeWidth={2.5} />
                    ) : (
                      <circle key={p.index} cx={p.cx} cy={p.cy} r={5} fill="#793AEC" stroke="#121216" strokeWidth={2} />
                    )
                  }}
                  label={(p: { x?: unknown; y?: unknown; value?: unknown; index?: number }) => {
                    const pt = pontos[p.index ?? 0]
                    if (!rotularTodos && !pt.recorde && p.index !== pontos.length - 1) return <g key={p.index} />
                    return (
                      <text key={p.index} x={Number(p.x)} y={Number(p.y) - 14} textAnchor="middle" fill={pt.recorde ? '#FCA5A5' : '#fff'} fontSize={13} fontWeight={700}>
                        {num(Number(p.value))}
                      </text>
                    )
                  }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 flex items-center gap-2 text-[13px] text-texto-2">
            <span className="size-2.5 rounded-full bg-alerta" /> recorde · maior carga de cada treino
          </p>
        </Card>

        <div className="grid grid-cols-3 gap-3">
          <Mini rotulo="Recorde" valor={`${num(recorde.carga)} × ${recorde.reps}`} />
          <Mini rotulo="Volume" valor={`${num(ultima.volume, 0)} kg`} />
          <Mini rotulo="Próxima" valor={proxima ? `${num(proxima.carga)} × ${proxima.reps}` : '—'} destaque={proxima?.subir} />
        </div>
        {proxima?.subir && (
          <p className="rounded-2xl bg-sucesso-fundo px-4 py-3 text-[15px] font-bold text-sucesso">
            12 repetições nas {ultima.series.length} séries: hora de subir para {num(proxima.carga)} kg.
          </p>
        )}

        <Card className="!pb-1">
          <h2 className="border-b border-borda pb-3 text-[19px] font-bold">Recordes recentes</h2>
          {recordes.map((r) => (
            <button
              key={r.id}
              onClick={() => setParams({ ex: r.id }, { replace: true })}
              className="flex min-h-[60px] w-full items-center gap-3 border-b border-borda text-left last:border-0"
            >
              <span className="min-w-0 flex-1 truncate text-[17px] font-bold">{r.nome}</span>
              <span className="text-[17px] text-texto-2">{num(r.carga)} kg</span>
              {diffDias(hoje, r.data) <= 7 ? <Selo tom="alerta">Novo</Selo> : <span className="w-14 text-right text-[15px] text-texto-2">{ddmm(r.data)}</span>}
            </button>
          ))}
        </Card>
        <p className="text-center text-[15px] text-texto-2">Quando fizer 12 repetições nas 3 séries, o app sugere subir a carga.</p>
      </div>
    </>
  )
}

function Mini({ rotulo, valor, destaque }: { rotulo: string; valor: string; destaque?: boolean }) {
  return (
    <Card className="!px-3 !py-3">
      <p className="text-[15px] font-bold text-texto-2">{rotulo}</p>
      <p className={destaque ? 'text-[22px] font-extrabold text-sucesso' : 'text-[22px] font-extrabold'}>{valor}</p>
    </Card>
  )
}
