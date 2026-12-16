import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ok, supabase } from '@/lib/supabase'
import { addDias, diffDias, hojeISO, segundaDa } from '@/lib/datas'
import type { Esteira, Exercicio, Rotina, Serie, Sessao } from '@/lib/tipos'
import { useUid } from './useAuth'

// ---------------- Catálogo e rotina ----------------
export function useExercicios() {
  return useQuery({
    queryKey: ['exercicios'],
    staleTime: 5 * 60_000,
    queryFn: async () => ok(await supabase.from('exercicios').select('*').order('nome')) as Exercicio[],
    select: (lista) => ({ lista, porId: new Map(lista.map((e) => [e.id, e])) }),
  })
}

export function useRotina() {
  return useQuery({
    queryKey: ['rotina'],
    staleTime: 5 * 60_000,
    queryFn: async () =>
      ok(await supabase.from('rotina').select('*, rotina_exercicios(*)').order('dia_semana').order('ordem')) as Rotina[],
    select: (lista) => ({ lista, porId: new Map(lista.map((r) => [r.id, r])) }),
  })
}

// ---------------- Semana ----------------
export type DadosSemana = { sessoes: Sessao[]; series: Pick<Serie, 'sessao_id' | 'exercicio_id' | 'feita'>[]; esteiras: Esteira[] }

/**
 * Sessões de uma semana (segunda a domingo). Para a semana atual e as futuras, cria as sessões
 * planejadas da rotina que ainda não existem (uma por treino por semana; a chave única evita duplicar).
 */
export function useSemana(segunda: string) {
  const uid = useUid()
  return useQuery({
    queryKey: ['semana', segunda],
    queryFn: async (): Promise<DadosSemana> => {
      if (diffDias(segunda, segundaDa(hojeISO())) >= 0) {
        const rotinas = ok(await supabase.from('rotina').select('id, dia_semana, horario').eq('ativo', true)) as Pick<Rotina, 'id' | 'dia_semana' | 'horario'>[]
        if (rotinas.length) {
          ok(
            await supabase.from('sessoes_treino').upsert(
              rotinas.map((r) => ({ user_id: uid, rotina_id: r.id, semana: segunda, data: addDias(segunda, r.dia_semana - 1), horario: r.horario })),
              { onConflict: 'user_id,rotina_id,semana', ignoreDuplicates: true },
            ),
          )
        }
      }
      const dom = addDias(segunda, 6)
      const sessoes = ok(
        await supabase
          .from('sessoes_treino')
          .select('*')
          .or(`and(data.gte.${segunda},data.lte.${dom}),and(movido_de.gte.${segunda},movido_de.lte.${dom})`)
          .order('data')
          .order('horario'),
      ) as Sessao[]
      const ids = sessoes.map((s) => s.id)
      if (!ids.length) return { sessoes, series: [], esteiras: [] }
      const [series, esteiras] = await Promise.all([
        supabase.from('series').select('sessao_id, exercicio_id, feita').in('sessao_id', ids),
        supabase.from('esteira').select('*').in('sessao_id', ids),
      ])
      return { sessoes, series: ok(series) as DadosSemana['series'], esteiras: ok(esteiras) as Esteira[] }
    },
  })
}

// ---------------- Sessão ----------------
export type DadosSessao = { sessao: Sessao; series: Serie[]; esteira: Esteira | null }

export function useSessao(id: string) {
  return useQuery({
    queryKey: ['sessao', id],
    queryFn: async (): Promise<DadosSessao> => {
      const [s, series, esteira] = await Promise.all([
        supabase.from('sessoes_treino').select('*').eq('id', id).single(),
        supabase.from('series').select('*').eq('sessao_id', id),
        supabase.from('esteira').select('*').eq('sessao_id', id).maybeSingle(),
      ])
      return { sessao: ok(s) as Sessao, series: ok(series) as Serie[], esteira: ok(esteira) as Esteira | null }
    },
  })
}

export type SerieHistorico = { exercicio_id: string; numero: number; carga_kg: number | null; reps: number | null; sessao_id: string; data: string }

/** Todas as séries feitas, com a data da sessão (para "última vez" e evolução das cargas). */
export function useHistoricoSeries() {
  return useQuery({
    queryKey: ['historico-series'],
    queryFn: async () => {
      const linhas = ok(
        await supabase.from('series').select('exercicio_id, numero, carga_kg, reps, sessao_id, sessoes_treino!inner(data)').eq('feita', true),
      ) as unknown as (Omit<SerieHistorico, 'data'> & { sessoes_treino: { data: string } })[]
      return linhas
        .map(({ sessoes_treino, ...s }) => ({ ...s, carga_kg: s.carga_kg == null ? null : Number(s.carga_kg), data: sessoes_treino.data }))
        .sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : a.numero - b.numero))
    },
  })
}

// ---------------- Mutações ----------------
export type PatchSessao = Partial<Pick<Sessao, 'data' | 'horario' | 'status' | 'movido_de' | 'juntado_com' | 'trocas' | 'extras' | 'inicio' | 'fim'>>

export function useTreinoMutacoes() {
  const qc = useQueryClient()
  const uid = useUid()
  const invalidarSemana = () => qc.invalidateQueries({ queryKey: ['semana'] })

  const atualizarSessoes = useMutation({
    mutationFn: async (lista: ({ id: string } & PatchSessao)[]) => {
      // Voltar para o dia original desfaz o "movido".
      const normal = lista.map(({ id, ...p }) =>
        p.data && p.movido_de && p.data === p.movido_de ? { id, ...p, movido_de: null, status: 'planejado' as const } : { id, ...p },
      )
      await Promise.all(normal.map(({ id, ...p }) => supabase.from('sessoes_treino').update(p).eq('id', id).then(ok)))
    },
    onSuccess: (_d, lista) => {
      invalidarSemana()
      lista.forEach((s) => qc.invalidateQueries({ queryKey: ['sessao', s.id] }))
    },
  })

  const salvarSeries = useMutation({
    mutationFn: async (lista: Omit<Serie, 'id'>[]) =>
      ok(await supabase.from('series').upsert(lista.map((s) => ({ ...s, user_id: uid })), { onConflict: 'sessao_id,exercicio_id,numero' })),
    onMutate: async (lista) => {
      const id = lista[0]?.sessao_id
      if (!id) return
      await qc.cancelQueries({ queryKey: ['sessao', id] })
      qc.setQueryData<DadosSessao>(['sessao', id], (d) => {
        if (!d) return d
        const series = [...d.series]
        for (const s of lista) {
          const i = series.findIndex((x) => x.exercicio_id === s.exercicio_id && x.numero === s.numero)
          if (i >= 0) series[i] = { ...series[i], ...s }
          else series.push({ ...s, id: `tmp-${s.exercicio_id}-${s.numero}` })
        }
        return { ...d, series }
      })
    },
    onSettled: (_d, _e, lista) => {
      qc.invalidateQueries({ queryKey: ['sessao', lista[0]?.sessao_id] })
      qc.invalidateQueries({ queryKey: ['historico-series'] })
      invalidarSemana()
    },
  })

  const salvarEsteira = useMutation({
    mutationFn: async (e: Omit<Esteira, 'id'>) => ok(await supabase.from('esteira').upsert({ ...e, user_id: uid }, { onConflict: 'sessao_id' })),
    onMutate: async (e) => {
      await qc.cancelQueries({ queryKey: ['sessao', e.sessao_id] })
      qc.setQueryData<DadosSessao>(['sessao', e.sessao_id], (d) => (d ? { ...d, esteira: { id: d.esteira?.id ?? 'tmp', ...e } } : d))
    },
    onSettled: (_d, _e, e) => {
      qc.invalidateQueries({ queryKey: ['sessao', e.sessao_id] })
      invalidarSemana()
    },
  })

  return { atualizarSessoes, salvarSeries, salvarEsteira }
}

export function useRotinaMutacoes() {
  const qc = useQueryClient()
  const uid = useUid()
  const invalidar = () => {
    qc.invalidateQueries({ queryKey: ['rotina'] })
    qc.invalidateQueries({ queryKey: ['exercicios'] })
    qc.invalidateQueries({ queryKey: ['semana'] })
  }
  return {
    atualizarRotina: useMutation({
      mutationFn: async ({ id, ...p }: { id: string } & Partial<Pick<Rotina, 'nome_treino' | 'dia_semana' | 'horario' | 'ativo'>>) =>
        ok(await supabase.from('rotina').update(p).eq('id', id)),
      onSuccess: invalidar,
    }),
    criarRotina: useMutation({
      mutationFn: async (p: Pick<Rotina, 'nome_treino' | 'dia_semana'>) => ok(await supabase.from('rotina').insert({ ...p, user_id: uid, ordem: p.dia_semana })),
      onSuccess: invalidar,
    }),
    adicionarExercicio: useMutation({
      mutationFn: async (p: { rotina_id: string; exercicio_id: string; ordem: number }) =>
        ok(await supabase.from('rotina_exercicios').insert({ ...p, user_id: uid })),
      onSuccess: invalidar,
    }),
    removerExercicio: useMutation({
      mutationFn: async (id: string) => ok(await supabase.from('rotina_exercicios').delete().eq('id', id)),
      onSuccess: invalidar,
    }),
    reordenar: useMutation({
      mutationFn: async (lista: { id: string; ordem: number }[]) =>
        Promise.all(lista.map((l) => supabase.from('rotina_exercicios').update({ ordem: l.ordem }).eq('id', l.id).then(ok))),
      onSuccess: invalidar,
    }),
    criarExercicio: useMutation({
      mutationFn: async (p: Pick<Exercicio, 'nome' | 'grupo' | 'equipamentos'>) =>
        ok(await supabase.from('exercicios').insert({ ...p, user_id: uid }).select().single()) as Exercicio,
      onSuccess: invalidar,
    }),
  }
}
