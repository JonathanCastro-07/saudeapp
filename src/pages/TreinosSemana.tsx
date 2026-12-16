import { useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { DndContext, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { ArrowLeftRight, ChevronLeft, ChevronRight, LineChart, Pencil } from 'lucide-react'
import { useRotina, useSemana, useTreinoMutacoes, type DadosSemana } from '@/hooks/useTreino'
import { useCorridas } from '@/hooks/useDados'
import { usePerfilPronto } from '@/hooks/usePerfil'
import { Barra, BotaoIcone, Carregando, Erro, Selo, cx } from '@/components/ui'
import { FolhaRemarcar } from '@/components/FolhaRemarcar'
import { FolhaCorrida } from '@/components/FolhaCorrida'
import { DIAS_CURTOS, DIAS_LONGOS, addDias, diaDoMes, diaSemana, diffDias, hhmm, hojeISO, intervaloSemana, paraISO, segundaDa } from '@/lib/datas'
import { progressoSessao } from '@/lib/treino'
import { PLANO_CORRIDA, planoComecou, semanaCorrida } from '@/lib/plano'
import type { Rotina, Sessao } from '@/lib/tipos'

export default function TreinosSemana() {
  const hoje = hojeISO()
  const [params, setParams] = useSearchParams()
  const segunda = segundaDa(paraISO(params.get('semana') ?? '') ?? hoje)
  const irPara = (s: string) => setParams(s === segundaDa(hoje) ? {} : { semana: s }, { replace: true })
  const nav = useNavigate()
  const perfil = usePerfilPronto()
  const semana = useSemana(segunda)
  const rotina = useRotina()
  const corridas = useCorridas()
  const { atualizarSessoes } = useTreinoMutacoes()
  const [remarcando, setRemarcando] = useState<Sessao | null>(null)
  const [corridaDia, setCorridaDia] = useState<string | null>(null)
  const sensores = useSensors(useSensor(PointerSensor, { activationConstraint: { delay: 300, tolerance: 8 } }))

  const domingo = addDias(segunda, 6)
  const erro = semana.error ?? rotina.error
  const dados = semana.data
  const rotinas = rotina.data?.porId

  function aoSoltar(e: DragEndEvent) {
    if (!dados || !e.over) return
    const a = dados.sessoes.find((s) => s.id === e.active.id)
    const destino = String(e.over.id)
    if (!a || a.data === destino) return
    const ocupante = dados.sessoes.find((s) => s.data === destino && s.id !== a.id && (s.status === 'planejado' || s.status === 'movido'))
    const lista = [{ id: a.id, data: destino, movido_de: a.movido_de ?? a.data, status: 'movido' as const }]
    if (ocupante) lista.push({ id: ocupante.id, data: a.data, movido_de: ocupante.movido_de ?? ocupante.data, status: 'movido' })
    atualizarSessoes.mutate(lista)
  }

  const sessoesDaSemana = dados?.sessoes.filter((s) => diffDias(s.data, segunda) >= 0 && diffDias(s.data, domingo) <= 0) ?? []
  const feitos = sessoesDaSemana.filter((s) => s.status === 'feito').length
  const total = sessoesDaSemana.filter((s) => s.status !== 'pulado' && !s.juntado_com).length
  const minEsteira = dados?.esteiras.filter((e) => e.feita).reduce((t, e) => t + (Number(e.minutos) || 0), 0) ?? 0

  return (
    <>
      <header className="flex items-center gap-3 pb-4 pt-seguro">
        <h1 className="flex-1 text-[30px] font-extrabold">Treinos</h1>
        <BotaoIcone aria-label="Evolução das cargas" className="size-12 border border-borda-forte bg-transparent" onClick={() => nav('/treino/cargas')}>
          <LineChart className="size-5" />
        </BotaoIcone>
        <button onClick={() => nav('/treino/rotina')} className="flex min-h-[48px] items-center gap-2 rounded-full border border-borda-forte px-4 text-[16px] font-bold">
          <Pencil className="size-4" /> Editar rotina
        </button>
      </header>

      <div className="mb-4 flex items-center gap-3">
        <BotaoIcone aria-label="Semana anterior" className="size-12" onClick={() => irPara(addDias(segunda, -7))}>
          <ChevronLeft className="size-6" />
        </BotaoIcone>
        <div className="flex-1 text-center">
          <p className="text-[19px] font-bold">{intervaloSemana(segunda)}</p>
          <p className="text-[15px] text-texto-2">
            {feitos} de {total} feitos · esteira {minEsteira} min
          </p>
        </div>
        <BotaoIcone aria-label="Próxima semana" className="size-12" onClick={() => irPara(addDias(segunda, 7))}>
          <ChevronRight className="size-6" />
        </BotaoIcone>
      </div>

      <Erro erro={erro} />
      {!dados || !rotinas || !corridas.data ? (
        <Carregando />
      ) : (
        <DndContext sensors={sensores} onDragEnd={aoSoltar}>
          <div className="space-y-3">
            {Array.from({ length: 7 }, (_, i) => addDias(segunda, i)).map((dia) => (
              <Dia key={dia} dia={dia}>
                {dados.sessoes
                  .filter((s) => s.data === dia)
                  .map((s) => (
                    <CardSessao
                      key={s.id}
                      sessao={s}
                      dados={dados}
                      rotinas={rotinas}
                      hoje={hoje}
                      onAbrir={() => nav(`/treino/sessao/${s.id}`)}
                      onRemarcar={() => setRemarcando(s)}
                    />
                  ))}
                {dados.sessoes
                  .filter((s) => s.movido_de === dia && s.data !== dia)
                  .map((s) => (
                    <Linha key={`f-${s.id}`} dia={dia} className="opacity-90">
                      <div className="min-w-0 flex-1">
                        <p className="text-[19px] font-bold text-texto-3 line-through">{rotinas.get(s.rotina_id)?.nome_treino}</p>
                        <p className="text-[15px] text-texto-2">
                          Movido para {DIAS_LONGOS[diaSemana(s.data)].toLowerCase()}
                          {diffDias(s.data, domingo) > 0 || diffDias(s.data, segunda) < 0 ? `, ${s.data.split('-').reverse().slice(0, 2).join('/')}` : ''}
                        </p>
                      </div>
                      <Selo>Movido</Selo>
                    </Linha>
                  ))}
                {diaSemana(dia) === 7 && (
                  <CardCorrida dia={dia} inicio={perfil.inicio_plano} horario={hhmm(perfil.horario_corrida)} feita={corridas.data.some((c) => c.data === dia)} onClick={() => setCorridaDia(dia)} />
                )}
                {!dados.sessoes.some((s) => s.data === dia || s.movido_de === dia) && diaSemana(dia) !== 7 && (
                  <Linha dia={dia} className="!border-dashed bg-transparent">
                    <p className="flex-1 text-[17px] text-texto-3">{diaSemana(dia) === 6 ? 'Folga' : 'Descanso'}</p>
                  </Linha>
                )}
              </Dia>
            ))}
          </div>
        </DndContext>
      )}
      <p className="mt-4 text-center text-[15px] text-texto-2">Toque e segure um treino para arrastar para outro dia</p>

      {dados && rotinas && (
        <FolhaRemarcar sessao={remarcando} sessoesSemana={sessoesDaSemana} rotinas={rotinas} domingo={domingo} onFechar={() => setRemarcando(null)} />
      )}
      <FolhaCorrida dia={corridaDia} onFechar={() => setCorridaDia(null)} />
    </>
  )
}

function Dia({ dia, children }: { dia: string; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: dia })
  return (
    <div ref={setNodeRef} className={cx('space-y-2 rounded-[22px] transition', isOver && 'ring-2 ring-roxo ring-offset-2 ring-offset-black')}>
      {children}
    </div>
  )
}

function RotuloDia({ dia, claro }: { dia: string; claro?: boolean }) {
  return (
    <div className="w-12 shrink-0 text-center">
      <p className={cx('text-[14px] font-bold uppercase', claro ? 'text-white/70' : 'text-texto-2')}>{DIAS_CURTOS[diaSemana(dia)]}</p>
      <p className="text-[26px] font-extrabold leading-tight">{diaDoMes(dia)}</p>
    </div>
  )
}

function Linha({ dia, children, className, onClick }: { dia: string; children: ReactNode; className?: string; onClick?: () => void }) {
  return (
    <div onClick={onClick} className={cx('flex min-h-[88px] items-center gap-3 rounded-[20px] border border-borda bg-card px-3 py-3', onClick && 'cursor-pointer', className)}>
      <RotuloDia dia={dia} />
      {children}
    </div>
  )
}

function CardSessao({
  sessao,
  dados,
  rotinas,
  hoje,
  onAbrir,
  onRemarcar,
}: {
  sessao: Sessao
  dados: DadosSemana
  rotinas: Map<string, Rotina>
  hoje: string
  onAbrir: () => void
  onRemarcar: () => void
}) {
  const feito = sessao.status === 'feito'
  const pulado = sessao.status === 'pulado'
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: sessao.id, disabled: feito || pulado })
  const rotina = rotinas.get(sessao.rotina_id)
  const nome = rotina?.nome_treino ?? 'Treino'
  const nEx = (rotina?.rotina_exercicios.length ?? 0) + sessao.extras.length
  const esteira = dados.esteiras.find((e) => e.sessao_id === sessao.id)
  const prog = progressoSessao(sessao, rotina, dados.series, esteira)
  const deOutroDia = sessao.movido_de ? DIAS_LONGOS[diaSemana(sessao.movido_de)].toLowerCase() : null
  const diaSemRotina = ![...rotinas.values()].some((r) => r.ativo && r.dia_semana === diaSemana(sessao.data))
  const estilo = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 30, position: 'relative' as const } : undefined
  const arrastar = { ref: setNodeRef, style: estilo, ...attributes, ...listeners, className: cx('touch-manipulation', isDragging && 'opacity-80 shadow-2xl') }
  const sub = (texto: string) => <p className="text-[15px] text-texto-2">{texto}</p>

  if (sessao.data === hoje && !feito && !pulado) {
    return (
      <div {...arrastar}>
        <div onClick={onAbrir} className="flex min-h-[96px] cursor-pointer items-center gap-3 rounded-[20px] bg-degrade-diag px-3 py-3">
          <RotuloDia dia={sessao.data} claro />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[19px] font-bold">
              {nome} {deOutroDia && <span className="text-[14px] font-medium text-white/70">· de {deOutroDia}</span>}
            </p>
            <Barra valor={prog.feitos / prog.total} cor="bg-roxo-claro" fundo="bg-white/20" className="my-2" />
            <p className="text-[15px] text-white/75">
              Hoje · {prog.feitos} de {prog.total} feitos
            </p>
          </div>
          <div className="flex flex-col items-center gap-1">
            <button className="min-h-[48px] rounded-full bg-white px-5 text-[17px] font-bold text-roxo-texto">{sessao.inicio ? 'Continuar' : 'Começar'}</button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                onRemarcar()
              }}
              className="min-h-[32px] text-[14px] text-white/80 underline"
            >
              Remarcar
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (feito) {
    const dur = sessao.inicio && sessao.fim ? Math.round((new Date(sessao.fim).getTime() - new Date(sessao.inicio).getTime()) / 60000) : null
    return (
      <Linha dia={sessao.data} onClick={onAbrir}>
        <div className="min-w-0 flex-1">
          <p className="text-[19px] font-bold">
            {nome} {deOutroDia && <span className="text-[14px] font-medium text-roxo-claro">· de {deOutroDia}</span>}
          </p>
          {sub([`${nEx} exercícios`, esteira?.feita && `esteira ${Number(esteira.minutos) || 0} min`, dur != null && `${dur} min`].filter(Boolean).join(' · '))}
        </div>
        <Selo tom="sucesso">Feito</Selo>
      </Linha>
    )
  }

  if (pulado) {
    return (
      <Linha dia={sessao.data} onClick={onRemarcar}>
        <div className="min-w-0 flex-1">
          <p className="text-[19px] font-bold text-texto-3 line-through">{nome}</p>
          {sub('Pulado esta semana')}
        </div>
        <Selo>Pulado</Selo>
      </Linha>
    )
  }

  const passado = diffDias(sessao.data, hoje) < 0
  const novoDia = !!sessao.movido_de && diaSemRotina
  return (
    <div {...arrastar}>
      <Linha dia={sessao.data} onClick={onAbrir} className={cx(novoDia && '!border-dashed !border-roxo/60')}>
        <div className="min-w-0 flex-1">
          <p className="text-[19px] font-bold">
            {nome} {deOutroDia && !novoDia && <span className="text-[14px] font-medium text-roxo-claro">· de {deOutroDia}</span>}
          </p>
          {novoDia
            ? sub(`Empurrado de ${deOutroDia} · ${DIAS_LONGOS[diaSemana(sessao.data)].toLowerCase()} de folga`)
            : passado
              ? sub('Não registrado')
              : sub(`${hhmm(sessao.horario)} · ${nEx} exercícios + esteira${sessao.juntado_com ? ' · versão curta' : ''}`)}
        </div>
        {novoDia && <Selo tom="sucesso" className="!bg-roxo/20">Novo dia</Selo>}
        {passado && !novoDia && <Selo>Pendente</Selo>}
        <BotaoIcone
          aria-label={`Remarcar ${nome}`}
          className="size-14 bg-black"
          onClick={(e) => {
            e.stopPropagation()
            onRemarcar()
          }}
        >
          <ArrowLeftRight className="size-6" />
        </BotaoIcone>
      </Linha>
    </div>
  )
}

function CardCorrida({ dia, inicio, horario, feita, onClick }: { dia: string; inicio: string; horario: string; feita: boolean; onClick: () => void }) {
  const semana = semanaCorrida(inicio, dia)
  const comecou = planoComecou(inicio, dia)
  return (
    <Linha dia={dia} onClick={onClick}>
      <div className="min-w-0 flex-1">
        <p className="text-[19px] font-bold">{comecou ? `Corrida · semana ${semana}` : 'Corrida · prévia'}</p>
        <p className="text-[15px] text-texto-2">
          {horario} · {PLANO_CORRIDA[semana - 1].resumo}
        </p>
      </div>
      {feita ? <Selo tom="sucesso">Feita</Selo> : <Selo tom="alerta">Corrida</Selo>}
    </Linha>
  )
}
