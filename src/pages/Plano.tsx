import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Sparkles, X } from 'lucide-react'
import { useChecklist, useChecklistMutacoes, useMedidas, usePressao } from '@/hooks/useDados'
import { useSemana } from '@/hooks/useTreino'
import { usePerfilPronto } from '@/hooks/usePerfil'
import { Barra, Caixa, Card, Carregando, Erro, cx } from '@/components/ui'
import { DIAS_CURTOS, addDias, ddmm, ddmmaaaa, diaSemana, diffDias, hhmm, hojeISO, isoDe, segundaDa } from '@/lib/datas'
import { num, sinal } from '@/lib/numeros'
import { fmtPar, media } from '@/lib/pressao'
import { PLANO_CORRIDA, TITULO_MES, intervaloDoMes, mesDoPlano, planoComecou, proximaRefeicaoLivre, proximoDomingo, semanaCorrida } from '@/lib/plano'

export default function Plano() {
  const hoje = hojeISO()
  const perfil = usePerfilPronto()
  const checklist = useChecklist()
  const { alternar, adicionar, apagar } = useChecklistMutacoes()
  const mesAtual = mesDoPlano(perfil.inicio_plano, hoje)
  const [mes, setMes] = useState(mesAtual)
  const [novo, setNovo] = useState('')
  const [editando, setEditando] = useState(false)

  const itens = (checklist.data ?? []).filter((i) => i.mes === mes)
  const feitos = itens.filter((i) => i.feito).length
  const { de, ate } = intervaloDoMes(perfil.inicio_plano, mes)
  const domingo = proximoDomingo(hoje)
  const semanaCorr = semanaCorrida(perfil.inicio_plano, domingo)
  const livre = proximaRefeicaoLivre(perfil.refeicao_livre_inicio, hoje)

  function incluir() {
    const texto = novo.trim()
    if (!texto) return
    adicionar.mutate({ mes, texto, ordem: (itens.at(-1)?.ordem ?? 0) + 1 }, { onSuccess: () => setNovo('') })
  }

  return (
    <>
      <header className="pb-4 pt-seguro">
        <h1 className="text-[30px] font-extrabold">Plano de 3 meses</h1>
        {!planoComecou(perfil.inicio_plano, hoje) && <p className="text-[16px] text-texto-2">Começa em {ddmmaaaa(perfil.inicio_plano)}. Até lá, vale como preparação.</p>}
      </header>

      <div className="space-y-4">
        <Resumo />

        <div className="flex gap-2">
          {[1, 2, 3].map((m) => (
            <button
              key={m}
              onClick={() => setMes(m)}
              className={cx('min-h-[44px] flex-1 rounded-full border text-[15px] font-bold', m === mes ? 'border-roxo bg-roxo-fundo text-white' : 'border-borda-forte text-texto-2')}
            >
              Mês {m}
              {m === mesAtual ? ' · atual' : ''}
            </button>
          ))}
        </div>

        <div className="rounded-[24px] bg-degrade-diag p-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[26px] font-extrabold">
              Mês {mes} · {TITULO_MES[mes]}
            </h2>
            <span className="shrink-0 text-[16px] text-white/75">
              {ddmm(de)} a {ddmm(ate)}
            </span>
          </div>
          <Barra valor={itens.length ? feitos / itens.length : 0} cor="bg-black" fundo="bg-white/30" className="my-3 !h-3" />
          <p className="text-[16px] text-white/85">
            {feitos} de {itens.length} itens concluídos
          </p>
        </div>

        <Card className="!py-1">
          <Erro erro={checklist.error} />
          {checklist.isPending && <Carregando />}
          {[...itens].sort((a, b) => Number(a.feito) - Number(b.feito) || a.ordem - b.ordem).map((i) => (
            <div key={i.id} className="flex min-h-[64px] items-center gap-2 border-b border-borda last:border-0">
              <Caixa marcada={i.feito} onChange={(feito) => alternar.mutate({ id: i.id, feito })} rotulo={i.texto} className="-ml-2" />
              <span className={cx('flex-1 text-[17px]', i.feito && 'text-texto-2 line-through')}>{i.texto}</span>
              {editando && (
                <button aria-label={`Apagar ${i.texto}`} className="grid size-11 place-items-center text-alerta-texto" onClick={() => apagar.mutate(i.id)}>
                  <X className="size-5" />
                </button>
              )}
            </div>
          ))}
          {!checklist.isPending && itens.length === 0 && <p className="py-4 text-texto-2">Nenhum item neste mês ainda.</p>}
          <div className="flex items-center gap-2 py-3">
            <input
              className="h-12 min-w-0 flex-1 rounded-2xl border border-borda-forte bg-transparent px-4 outline-none focus:border-roxo"
              placeholder="Novo item"
              value={novo}
              onChange={(e) => setNovo(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && incluir()}
            />
            <button aria-label="Adicionar item" onClick={incluir} className="grid size-12 place-items-center rounded-2xl bg-roxo">
              <Plus className="size-5" />
            </button>
          </div>
          {itens.length > 0 && (
            <button className="mb-2 min-h-[40px] text-[14px] text-roxo-claro" onClick={() => setEditando(!editando)}>
              {editando ? 'Concluir edição' : 'Remover itens'}
            </button>
          )}
        </Card>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[20px] bg-[#1f1010] p-4">
            <p className="text-[16px] font-bold text-alerta">Próxima corrida</p>
            <p className="text-[22px] font-extrabold">
              {diffDias(domingo, hoje) === 0 ? 'Hoje' : 'Dom'} · {hhmm(perfil.horario_corrida)}
            </p>
            <p className="text-[15px] text-texto-2">{planoComecou(perfil.inicio_plano, domingo) ? `Semana ${semanaCorr} de 12` : 'Prévia da semana 1'}</p>
          </div>
          <div className="rounded-[20px] bg-[#1f1a08] p-4">
            <p className="text-[16px] font-bold text-livre">Refeição livre</p>
            <p className="text-[22px] font-extrabold">
              {livre === hoje ? 'Hoje' : DIAS_CURTOS[diaSemana(livre)]} · {ddmm(livre)}
            </p>
            <p className="text-[15px] text-texto-2">A cada 15 dias</p>
          </div>
        </div>
        <Link to="/medidas" className="block min-h-[44px] text-center text-[16px] font-bold text-roxo-claro">
          Peso e medidas →
        </Link>
      </div>
    </>
  )
}

/** Resumo da semana montado a partir dos dados (pressão, treinos, peso e corrida). */
function Resumo() {
  const hoje = hojeISO()
  const perfil = usePerfilPronto()
  const pressao = usePressao()
  const medidas = useMedidas()
  const semana = useSemana(segundaDa(hoje))
  if (pressao.isPending || medidas.isPending || semana.isPending) return <Card><Carregando /></Card>

  const lista = pressao.data ?? []
  const idade = (iso: string) => diffDias(hoje, isoDe(iso))
  const m7 = media(lista.filter((p) => idade(p.medido_em) < 7))
  const m7ant = media(lista.filter((p) => idade(p.medido_em) >= 7 && idade(p.medido_em) < 14))
  const ultimas = lista.slice(0, 5)
  const frases: ReactNode[] = []

  if (m7) {
    const verbo = !m7ant ? 'está em' : m7.sistolica < m7ant.sistolica - 1 ? 'caiu para' : m7.sistolica > m7ant.sistolica + 1 ? 'subiu para' : 'ficou estável em'
    frases.push(
      <>
        Sua pressão média {verbo} <b>{fmtPar(m7)}</b>
        {ultimas.length >= 3 && (
          <>
            , e as {ultimas.length} últimas medições ficaram em até {Math.max(...ultimas.map((p) => p.sistolica))}/{Math.max(...ultimas.map((p) => p.diastolica ?? 0)) || '—'}
          </>
        )}
        .
      </>,
    )
  } else frases.push(<>Nenhuma medição de pressão nos últimos 7 dias.</>)

  const sessoes = (semana.data?.sessoes ?? []).filter((s) => diffDias(s.data, segundaDa(hoje)) >= 0 && diffDias(s.data, addDias(segundaDa(hoje), 6)) <= 0)
  const total = sessoes.filter((s) => s.status !== 'pulado' && !s.juntado_com).length
  const feitos = sessoes.filter((s) => s.status === 'feito').length
  if (total) frases.push(<> Treinos da semana: <b>{feitos} de {total}</b>.</>)

  const pesos = (medidas.data ?? []).filter((m) => m.peso_kg != null)
  if (pesos[0]) {
    const dias = diffDias(hoje, pesos[0].data)
    const falta = Number(perfil.meta_peso_kg) - Number(pesos[0].peso_kg)
    frases.push(
      dias >= 15 ? (
        <> Já faz {dias} dias da última pesagem: hora de medir peso e cintura.</>
      ) : (
        <>
          {' '}
          Último peso: <b>{num(pesos[0].peso_kg)} kg</b>
          {pesos[1] ? ` (${sinal(Number(pesos[0].peso_kg) - Number(pesos[1].peso_kg))} kg)` : ''}
          {falta > 0 ? `, faltam ${num(falta)} kg para a meta.` : ', meta alcançada!'}
        </>
      ),
    )
  } else frases.push(<> Falta registrar o peso.</>)

  const dom = proximoDomingo(hoje)
  const sem = semanaCorrida(perfil.inicio_plano, dom)
  frases.push(
    <>
      {' '}
      {planoComecou(perfil.inicio_plano, dom) ? `Para a semana ${sem} da corrida` : 'Para a prévia da corrida'}: {PLANO_CORRIDA[sem - 1].detalhe}.
    </>,
  )

  return (
    <div className="rounded-[24px] border border-roxo/50 bg-card p-5">
      <p className="mb-2 flex items-center gap-3 text-[18px] font-bold">
        <span className="grid size-10 place-items-center rounded-full bg-alerta">
          <Sparkles className="size-5" />
        </span>
        Resumo da semana
      </p>
      <p className="text-[17px] leading-relaxed">{frases.map((f, i) => <span key={i}>{f}</span>)}</p>
      <p className="mt-3 text-[13px] text-texto-2">Gerado a partir dos seus registros</p>
    </div>
  )
}
