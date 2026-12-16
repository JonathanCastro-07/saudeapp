import { useMemo, useState, type ReactNode } from 'react'
import { Botao, Folha, cx } from './ui'
import { DIAS_CURTOS, DIAS_LONGOS, addDias, ddmm, diaDoMes, diaSemana, hhmm, paraISO } from '@/lib/datas'
import { planejarRemarcacao } from '@/lib/treino'
import type { Rotina, Sessao } from '@/lib/tipos'
import { useTreinoMutacoes, type PatchSessao } from '@/hooks/useTreino'

type Acao = 'mover' | 'juntar' | 'pular'

export function FolhaRemarcar({
  sessao,
  sessoesSemana,
  rotinas,
  domingo,
  onFechar,
}: {
  sessao: Sessao | null
  sessoesSemana: Sessao[]
  rotinas: Map<string, Rotina>
  domingo: string
  onFechar: () => void
}) {
  if (!sessao) return null
  return <Conteudo key={sessao.id} sessao={sessao} sessoesSemana={sessoesSemana} rotinas={rotinas} domingo={domingo} onFechar={onFechar} />
}

function Conteudo({ sessao, sessoesSemana, rotinas, domingo, onFechar }: { sessao: Sessao; sessoesSemana: Sessao[]; rotinas: Map<string, Rotina>; domingo: string; onFechar: () => void }) {
  const { atualizarSessoes } = useTreinoMutacoes()
  const nome = rotinas.get(sessao.rotina_id)?.nome_treino ?? 'treino'
  const rapidos = [1, 2, 3].map((n) => addDias(sessao.data, n))
  const [acao, setAcao] = useState<Acao>('mover')
  const [data, setData] = useState(rapidos[0])
  const [outra, setOutra] = useState(false)
  const [horario, setHorario] = useState(hhmm(sessao.horario))
  const [empurrar, setEmpurrar] = useState(true)
  const candidatos = sessoesSemana.filter((s) => s.id !== sessao.id && s.status !== 'pulado' && s.status !== 'feito' && !s.juntado_com)
  const [juntarCom, setJuntarCom] = useState(candidatos[0]?.id ?? '')

  const plano = useMemo(() => planejarRemarcacao(sessoesSemana, sessao, data, empurrar, domingo), [sessoesSemana, sessao, data, empurrar, domingo])
  const empurrados = plano.slice(1)
  const textoEmpurrar = empurrados.length
    ? empurrados
        .map((u) => `${rotinas.get(sessoesSemana.find((s) => s.id === u.id)?.rotina_id ?? '')?.nome_treino} vai para ${DIAS_LONGOS[diaSemana(u.data)].toLowerCase()}`)
        .join('; ')
    : 'Nenhum treino depois deste na semana'

  function confirmar() {
    let lista: ({ id: string } & PatchSessao)[] = []
    if (acao === 'pular') lista = [{ id: sessao.id, status: 'pulado' }]
    if (acao === 'juntar') {
      const alvo = candidatos.find((c) => c.id === juntarCom)
      if (!alvo) return
      lista = [{ id: sessao.id, data: alvo.data, horario: alvo.horario, movido_de: sessao.movido_de ?? sessao.data, status: 'movido', juntado_com: alvo.id }]
    }
    if (acao === 'mover') {
      lista = (empurrar ? plano : plano.slice(0, 1)).map((u) => ({ ...u, juntado_com: null }))
      lista[0] = { ...lista[0], horario }
    }
    atualizarSessoes.mutate(lista, { onSuccess: onFechar })
  }

  const opcao = (id: Acao, titulo: string, sub: string, filhos?: ReactNode) => (
    <div
      onClick={() => setAcao(id)}
      className={cx('rounded-[20px] border p-4 transition', acao === id ? 'border-2 border-roxo bg-roxo-fundo' : 'border-borda-forte')}
    >
      <div className="flex items-start gap-3">
        <span className={cx('mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border-2', acao === id ? 'border-white bg-white' : 'border-white/40 bg-white')}>
          {acao === id && <span className="size-4 rounded-full bg-roxo" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[18px] font-bold">{titulo}</p>
          {sub && <p className="text-[15px] text-texto-2">{sub}</p>}
          {acao === id && filhos}
        </div>
      </div>
    </div>
  )

  const chip = (ativo: boolean) => cx('min-h-[48px] rounded-2xl border px-4 text-[17px]', ativo ? 'border-transparent bg-roxo font-bold' : 'border-borda-forte bg-black')

  return (
    <Folha aberta onFechar={onFechar} titulo={`Remarcar ${nome}`} subtitulo={`${DIAS_LONGOS[diaSemana(sessao.data)]}, ${ddmm(sessao.data)} · ${hhmm(sessao.horario)}`}>
      <div className="space-y-3">
        {opcao(
          'mover',
          'Mover para outro dia',
          '',
          <div className="mt-3 space-y-3">
            <div className="flex flex-wrap gap-2">
              {rapidos.map((d) => (
                <button key={d} className={chip(!outra && data === d)} onClick={() => { setOutra(false); setData(d) }}>
                  {DIAS_CURTOS[diaSemana(d)]} {diaDoMes(d)}
                </button>
              ))}
              <button className={chip(outra)} onClick={() => setOutra(true)}>
                Outra data
              </button>
            </div>
            {outra && (
              <input
                type="date"
                className="h-12 w-full rounded-2xl border border-borda-forte bg-black px-4 outline-none focus:border-roxo"
                value={data}
                onChange={(e) => paraISO(e.target.value) && setData(e.target.value)}
              />
            )}
            <label className="flex items-center gap-3">
              <span className="text-[16px] text-texto-2">Horário</span>
              <input
                type="time"
                className="h-12 rounded-2xl border border-borda-forte bg-black px-4 text-[18px] font-bold outline-none focus:border-roxo"
                value={horario}
                onChange={(e) => setHorario(e.target.value)}
              />
            </label>
          </div>,
        )}
        {opcao(
          'juntar',
          'Juntar com outro treino',
          candidatos.length ? `Versão curta (2 séries) junto com ${rotinas.get(candidatos.find((c) => c.id === juntarCom)?.rotina_id ?? '')?.nome_treino}` : 'Não há outro treino pendente nesta semana',
          candidatos.length > 1 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {candidatos.map((c) => (
                <button key={c.id} className={chip(juntarCom === c.id)} onClick={() => setJuntarCom(c.id)}>
                  {rotinas.get(c.rotina_id)?.nome_treino} · {DIAS_CURTOS[diaSemana(c.data)]}
                </button>
              ))}
            </div>
          ),
        )}
        {opcao('pular', 'Pular esta semana', 'Fica registrado como pulado')}

        {acao === 'mover' && (
          <div className="flex items-center gap-3 rounded-[20px] bg-black p-4">
            <div className="flex-1">
              <p className="text-[18px] font-bold">Empurrar os treinos seguintes</p>
              <p className="text-[15px] text-texto-2">{textoEmpurrar}</p>
            </div>
            <button
              role="switch"
              aria-checked={empurrar}
              aria-label="Empurrar os treinos seguintes"
              onClick={() => setEmpurrar(!empurrar)}
              className={cx('relative h-8 w-14 shrink-0 rounded-full transition', empurrar ? 'bg-roxo' : 'bg-white/20')}
            >
              <span className={cx('absolute top-1 size-6 rounded-full bg-white transition-all', empurrar ? 'left-7' : 'left-1')} />
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 pt-1">
          <Botao variante="secundario" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao onClick={confirmar} carregando={atualizarSessoes.isPending} disabled={acao === 'juntar' && !candidatos.length}>
            Confirmar
          </Botao>
        </div>
        {atualizarSessoes.error && <p className="text-alerta-texto">{atualizarSessoes.error.message}</p>}
      </div>
    </Folha>
  )
}
