import { useMemo, useState } from 'react'
import { Plus, Undo2 } from 'lucide-react'
import { useAgua, useDietaDia, useDietaOpcoes, useEscolherOpcao } from '@/hooks/useDados'
import { usePerfilPronto } from '@/hooks/usePerfil'
import { Barra, Card, Carregando, Erro, cx } from '@/components/ui'
import { DIAS_CURTOS, ddmm, diaSemana, hhmm, hojeISO, minutosAgora } from '@/lib/datas'
import { num } from '@/lib/numeros'
import { proximaRefeicaoLivre } from '@/lib/plano'
import type { DietaOpcao, Opcao } from '@/lib/tipos'

const COR_OPCAO: Record<Opcao, string> = { A: 'bg-roxo text-white', B: 'bg-alerta text-black', C: 'bg-livre text-black' }

type Refeicao = { nome: string; horario: string; minutos: number; opcoes: DietaOpcao[] }

export default function Dieta() {
  const hoje = hojeISO()
  const perfil = usePerfilPronto()
  const opcoes = useDietaOpcoes()
  const dia = useDietaDia(hoje)
  const escolher = useEscolherOpcao(hoje)
  const agua = useAgua(hoje)
  const [abertas, setAbertas] = useState<Record<string, boolean>>({})
  const [aba, setAba] = useState<Record<string, Opcao>>({})

  const refeicoes: Refeicao[] = useMemo(() => {
    const m = new Map<string, Refeicao>()
    for (const o of opcoes.data ?? []) {
      const r = m.get(o.refeicao) ?? { nome: o.refeicao, horario: hhmm(o.horario), minutos: toMin(o.horario), opcoes: [] }
      r.opcoes.push(o)
      m.set(o.refeicao, r)
    }
    return [...m.values()].sort((a, b) => a.minutos - b.minutos)
  }, [opcoes.data])

  const agora = minutosAgora()
  const atual = [...refeicoes].reverse().find((r) => r.minutos - 30 <= agora)?.nome ?? refeicoes[0]?.nome
  const escolhas = new Map((dia.data?.escolhas ?? []).map((e) => [e.refeicao, e.opcao]))
  const escolhidas = refeicoes.map((r) => r.opcoes.find((o) => o.opcao === escolhas.get(r.nome))).filter(Boolean) as DietaOpcao[]
  const kcal = escolhidas.reduce((t, o) => t + (o.kcal ?? 0), 0)
  const prot = escolhidas.reduce((t, o) => t + (o.proteina_g ?? 0), 0)
  const ml = (dia.data?.agua ?? []).reduce((t, a) => t + a.ml, 0)
  const ultimaAgua = dia.data?.agua.at(-1)

  const livre = proximaRefeicaoLivre(perfil.refeicao_livre_inicio, hoje)
  const livreHoje = livre === hoje

  return (
    <>
      <header className="flex items-center justify-between gap-3 pb-4 pt-seguro">
        <h1 className="text-[30px] font-extrabold">Dieta</h1>
        <span className="rounded-full bg-livre-fundo px-4 py-2 text-[16px] font-bold text-livre">
          {livreHoje ? 'Hoje: refeição livre' : `Refeição livre: ${DIAS_CURTOS[diaSemana(livre)].toLowerCase()} ${ddmm(livre)}`}
        </span>
      </header>

      <Erro erro={opcoes.error ?? dia.error} />
      {opcoes.isPending || dia.isPending ? (
        <Carregando />
      ) : (
        <div className="space-y-3">
          <Card className="grid grid-cols-3 gap-4 !p-5">
            <Meta rotulo="Calorias" valor={num(kcal, 0)} meta={`/${num(perfil.meta_kcal, 0)}`} progresso={kcal / perfil.meta_kcal} cor="bg-roxo-azul" />
            <Meta rotulo="Proteína" valor={num(prot, 0)} meta={`/${perfil.meta_proteina_g} g`} progresso={prot / perfil.meta_proteina_g} cor="bg-roxo" />
            <div>
              <Meta rotulo="Água" valor={num(ml / 1000)} meta={`/${num(perfil.meta_agua_ml / 1000)} L`} progresso={ml / perfil.meta_agua_ml} cor="bg-agua" />
              <div className="mt-2 flex gap-1">
                <button
                  onClick={() => agua.adicionar.mutate(250)}
                  disabled={agua.adicionar.isPending}
                  className="flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-full bg-agua/15 text-[14px] font-bold text-agua"
                >
                  <Plus className="size-4" /> 250 ml
                </button>
                {ultimaAgua && (
                  <button aria-label="Desfazer último copo" onClick={() => agua.desfazer.mutate(ultimaAgua.id)} className="grid size-11 place-items-center rounded-full bg-white/[0.06] text-texto-2">
                    <Undo2 className="size-4" />
                  </button>
                )}
              </div>
            </div>
          </Card>

          {refeicoes.map((r) => {
            const escolhida = escolhas.get(r.nome)
            const aberta = abertas[r.nome] ?? r.nome === atual
            const opcaoVista = aba[r.nome] ?? escolhida ?? 'A'
            const vista = r.opcoes.find((o) => o.opcao === opcaoVista)
            const resumo = (o: DietaOpcao) => o.itens.map((i) => i.replace(/\s*\(.*?\)/g, '').toLowerCase()).join(', ')
            const ehAtual = r.nome === atual
            return (
              <Card key={r.nome} className={cx('!p-0', aberta && ehAtual && 'border-2 !border-roxo')}>
                <button className="flex min-h-[72px] w-full items-center gap-3 px-5 py-3 text-left" onClick={() => setAbertas({ ...abertas, [r.nome]: !aberta })}>
                  <div className="min-w-0 flex-1">
                    <p className="text-[19px] font-bold">
                      {r.nome} <span className="font-normal text-texto-2">{r.horario}{ehAtual ? ' · agora' : ''}{r.nome === 'Jantar' ? ' · pós-treino' : ''}</span>
                    </p>
                    {!aberta && (
                      <p className="truncate text-[16px] text-texto-2">
                        {escolhida ? `${escolhida} · ${resumo(r.opcoes.find((o) => o.opcao === escolhida)!)}` : 'Escolha A, B ou C'}
                      </p>
                    )}
                  </div>
                  {aberta && vista?.kcal != null && <span className="text-[16px] text-texto-2">~{vista.kcal} kcal</span>}
                  {!aberta && escolhida && <span className={cx('grid size-11 place-items-center rounded-xl text-[17px] font-extrabold', COR_OPCAO[escolhida])}>{escolhida}</span>}
                </button>
                {aberta && (
                  <div className="px-5 pb-5">
                    <div className="grid grid-cols-3 gap-1 rounded-2xl bg-white/[0.06] p-1" role="tablist">
                      {r.opcoes.map((o) => (
                        <button
                          key={o.opcao}
                          role="tab"
                          aria-selected={opcaoVista === o.opcao}
                          onClick={() => {
                            setAba({ ...aba, [r.nome]: o.opcao })
                            escolher.mutate({ refeicao: r.nome, opcao: o.opcao })
                          }}
                          className={cx(
                            'min-h-[52px] rounded-xl text-[17px]',
                            opcaoVista === o.opcao ? 'border-2 border-roxo bg-black font-bold text-white' : 'text-texto-2',
                          )}
                        >
                          Opção {o.opcao}
                          {escolhida === o.opcao && ' ✓'}
                        </button>
                      ))}
                    </div>
                    <ul className="mt-4 list-disc space-y-1.5 pl-6 text-[18px]">
                      {vista?.itens.map((i) => <li key={i}>{i}</li>)}
                    </ul>
                    {vista?.proteina_g != null && <p className="mt-3 text-[14px] text-texto-2">~{vista.proteina_g} g de proteína</p>}
                  </div>
                )}
              </Card>
            )
          })}
          <p className="pt-1 text-center text-[16px] text-texto-2">Sal até {perfil.meta_sal_g} g por dia · sem açúcar no café</p>
          <p className="text-center text-[13px] text-texto-3">Calorias e proteína são estimativas de cada opção.</p>
        </div>
      )}
    </>
  )
}

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

function Meta({ rotulo, valor, meta, progresso, cor }: { rotulo: string; valor: string; meta: string; progresso: number; cor: string }) {
  return (
    <div>
      <p className="text-[16px] font-bold text-texto-2">{rotulo}</p>
      <p className="mb-2 whitespace-nowrap">
        <span className="text-[24px] font-extrabold">{valor}</span>
        <span className="text-[14px] font-bold text-texto-2">{meta}</span>
      </p>
      <Barra valor={progresso} cor={cor} />
    </div>
  )
}
