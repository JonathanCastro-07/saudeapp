import { useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { useExercicios, useRotina, useRotinaMutacoes } from '@/hooks/useTreino'
import { Botao, Cabecalho, Card, Carregando, Erro, Folha, cx } from '@/components/ui'
import { DIAS_LONGOS, hhmm } from '@/lib/datas'
import type { Rotina } from '@/lib/tipos'

export default function EditarRotina() {
  const rotina = useRotina()
  const exQ = useExercicios()
  const m = useRotinaMutacoes()
  const [adicionarEm, setAdicionarEm] = useState<Rotina | null>(null)

  if (rotina.error || exQ.error) return <><Cabecalho titulo="Editar rotina" voltar="/treino" /><Erro erro={rotina.error ?? exQ.error} /></>
  if (!rotina.data || !exQ.data) return <><Cabecalho titulo="Editar rotina" voltar="/treino" /><Carregando /></>

  const usados = new Set(rotina.data.lista.filter((r) => r.ativo).map((r) => r.dia_semana))
  const diaLivre = [1, 2, 3, 4, 5, 6].find((d) => !usados.has(d)) ?? 6
  const erro = Object.values(m).find((x) => x.error)?.error

  return (
    <>
      <Cabecalho titulo="Editar rotina" voltar="/treino" />
      <p className="mb-4 text-[16px] text-texto-2">
        A divisão fixa da semana. As mudanças valem para os treinos ainda não feitos. Domingo é da corrida.
      </p>
      <Erro erro={erro} />
      <div className="space-y-4">
        {rotina.data.lista.map((r) => {
          const lista = [...r.rotina_exercicios].sort((a, b) => a.ordem - b.ordem)
          return (
            <Card key={r.id} className={cx('!p-4', !r.ativo && 'opacity-60')}>
              <div className="grid grid-cols-[1fr_auto] gap-2">
                <input
                  defaultValue={r.nome_treino}
                  aria-label="Nome do treino"
                  onBlur={(e) => e.target.value.trim() && e.target.value !== r.nome_treino && m.atualizarRotina.mutate({ id: r.id, nome_treino: e.target.value.trim() })}
                  className="h-12 min-w-0 rounded-xl border border-borda-forte bg-transparent px-3 text-[19px] font-bold outline-none focus:border-roxo"
                />
                <input
                  type="time"
                  aria-label="Horário"
                  defaultValue={hhmm(r.horario)}
                  onBlur={(e) => e.target.value && e.target.value !== hhmm(r.horario) && m.atualizarRotina.mutate({ id: r.id, horario: e.target.value })}
                  className="h-12 rounded-xl border border-borda-forte bg-transparent px-3 outline-none focus:border-roxo"
                />
              </div>
              <div className="mt-2 flex items-center gap-2">
                <select
                  value={r.dia_semana}
                  aria-label="Dia da semana"
                  onChange={(e) => m.atualizarRotina.mutate({ id: r.id, dia_semana: Number(e.target.value) })}
                  className="h-11 flex-1 rounded-xl border border-borda-forte bg-card px-3 outline-none"
                >
                  {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                    <option key={d} value={d}>
                      {DIAS_LONGOS[d]}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => m.atualizarRotina.mutate({ id: r.id, ativo: !r.ativo })}
                  className="min-h-[44px] rounded-full border border-borda-forte px-4 text-[14px] font-bold"
                >
                  {r.ativo ? 'Desativar' : 'Reativar'}
                </button>
              </div>

              <ul className="mt-3 divide-y divide-borda">
                {lista.map((re, i) => {
                  const ex = exQ.data.porId.get(re.exercicio_id)
                  const trocar = (j: number) =>
                    m.reordenar.mutate([
                      { id: re.id, ordem: lista[j].ordem },
                      { id: lista[j].id, ordem: re.ordem === lista[j].ordem ? re.ordem + (j > i ? 1 : -1) : re.ordem },
                    ])
                  return (
                    <li key={re.id} className="flex min-h-[52px] items-center gap-1">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[16px] font-bold">{ex?.nome}</span>
                        <span className="text-[13px] text-texto-2">
                          {re.series} × {re.reps_min}–{re.reps_max} · {ex?.equipamentos.join(', ')}
                        </span>
                      </span>
                      <button aria-label="Subir" disabled={i === 0} onClick={() => trocar(i - 1)} className="grid size-10 place-items-center disabled:opacity-20">
                        <ArrowUp className="size-4" />
                      </button>
                      <button aria-label="Descer" disabled={i === lista.length - 1} onClick={() => trocar(i + 1)} className="grid size-10 place-items-center disabled:opacity-20">
                        <ArrowDown className="size-4" />
                      </button>
                      <button aria-label={`Remover ${ex?.nome}`} onClick={() => confirm(`Remover ${ex?.nome} de ${r.nome_treino}?`) && m.removerExercicio.mutate(re.id)} className="grid size-10 place-items-center text-alerta-texto">
                        <Trash2 className="size-4" />
                      </button>
                    </li>
                  )
                })}
              </ul>
              <button onClick={() => setAdicionarEm(r)} className="mt-2 flex min-h-[44px] items-center gap-1 text-[15px] font-bold text-roxo-claro">
                <Plus className="size-4" /> Adicionar exercício
              </button>
            </Card>
          )
        })}
        <Botao variante="secundario" className="w-full" onClick={() => m.criarRotina.mutate({ nome_treino: 'Novo treino', dia_semana: diaLivre })} carregando={m.criarRotina.isPending}>
          <Plus className="size-5" /> Novo dia de treino
        </Botao>
      </div>

      <FolhaAdicionar rotina={adicionarEm} onFechar={() => setAdicionarEm(null)} />
    </>
  )
}

function FolhaAdicionar({ rotina, onFechar }: { rotina: Rotina | null; onFechar: () => void }) {
  const exQ = useExercicios()
  const m = useRotinaMutacoes()
  const [busca, setBusca] = useState('')
  const [nome, setNome] = useState('')
  const [equip, setEquip] = useState('')
  if (!rotina || !exQ.data) return null
  const presentes = new Set(rotina.rotina_exercicios.map((re) => re.exercicio_id))
  const ordem = Math.max(0, ...rotina.rotina_exercicios.map((re) => re.ordem)) + 1
  const lista = exQ.data.lista.filter((e) => !presentes.has(e.id) && e.nome.toLowerCase().includes(busca.toLowerCase()))
  const add = (exercicio_id: string) => m.adicionarExercicio.mutate({ rotina_id: rotina.id, exercicio_id, ordem }, { onSuccess: onFechar })
  const campo = 'h-12 w-full rounded-2xl border border-borda-forte bg-transparent px-4 outline-none focus:border-roxo'

  return (
    <Folha aberta onFechar={onFechar} titulo={`Adicionar em ${rotina.nome_treino}`}>
      <input className={cx(campo, 'mb-3')} placeholder="Buscar no catálogo" value={busca} onChange={(e) => setBusca(e.target.value)} />
      <div className="max-h-[40dvh] space-y-2 overflow-y-auto">
        {lista.map((e) => (
          <button key={e.id} onClick={() => add(e.id)} className="w-full rounded-2xl border border-borda-forte px-4 py-3 text-left">
            <span className="block text-[17px] font-bold">{e.nome}</span>
            <span className="text-[14px] text-texto-2">{[e.grupo, ...e.equipamentos].filter(Boolean).join(' · ')}</span>
          </button>
        ))}
      </div>
      <div className="mt-5 space-y-2 border-t border-borda pt-4">
        <p className="text-[16px] font-bold">Ou crie um exercício novo</p>
        <input className={campo} placeholder="Nome" value={nome} onChange={(e) => setNome(e.target.value)} />
        <input className={campo} placeholder="Equipamentos, separados por vírgula" value={equip} onChange={(e) => setEquip(e.target.value)} />
        <Botao
          className="w-full"
          disabled={!nome.trim()}
          carregando={m.criarExercicio.isPending}
          onClick={() =>
            m.criarExercicio.mutate(
              { nome: nome.trim(), grupo: '', equipamentos: equip.split(',').map((s) => s.trim()).filter(Boolean) },
              { onSuccess: (ex) => add(ex.id) },
            )
          }
        >
          Criar e adicionar
        </Botao>
      </div>
    </Folha>
  )
}
