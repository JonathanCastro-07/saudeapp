// Pressão, medidas, dieta, checklist e corridas.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ok, supabase } from '@/lib/supabase'
import type { Agua, ChecklistItem, Corrida, DietaEscolha, DietaOpcao, Medida, Opcao, Pressao } from '@/lib/tipos'
import { useUid } from './useAuth'

// ---------------- Pressão ----------------
export function usePressao() {
  return useQuery({
    queryKey: ['pressao'],
    queryFn: async () => ok(await supabase.from('pressao').select('*').order('medido_em', { ascending: false })) as Pressao[],
  })
}
export function useSalvarPressao() {
  const qc = useQueryClient()
  const uid = useUid()
  return useMutation({
    mutationFn: async (p: Omit<Pressao, 'id'>) => ok(await supabase.from('pressao').insert({ ...p, user_id: uid }).select().single()) as Pressao,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pressao'] }),
  })
}
export function useApagarPressao() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => ok(await supabase.from('pressao').delete().eq('id', id)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pressao'] }),
  })
}

// ---------------- Medidas ----------------
export function useMedidas() {
  return useQuery({
    queryKey: ['medidas'],
    queryFn: async () =>
      ok(await supabase.from('medidas').select('*').order('data', { ascending: false }).order('created_at', { ascending: false })) as Medida[],
  })
}
export function useSalvarMedida() {
  const qc = useQueryClient()
  const uid = useUid()
  return useMutation({
    mutationFn: async (m: Omit<Medida, 'id'>) => ok(await supabase.from('medidas').insert({ ...m, user_id: uid })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['medidas'] }),
  })
}
export function useApagarMedida() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => ok(await supabase.from('medidas').delete().eq('id', id)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['medidas'] }),
  })
}

// ---------------- Dieta ----------------
export function useDietaOpcoes() {
  return useQuery({
    queryKey: ['dieta-opcoes'],
    staleTime: 10 * 60_000,
    queryFn: async () => ok(await supabase.from('dieta_opcoes').select('*').order('horario').order('opcao')) as DietaOpcao[],
  })
}
export function useDietaDia(data: string) {
  return useQuery({
    queryKey: ['dieta-dia', data],
    queryFn: async () => {
      const [escolhas, agua] = await Promise.all([
        supabase.from('dieta_escolhas').select('*').eq('data', data),
        supabase.from('agua').select('*').eq('data', data).order('created_at'),
      ])
      return { escolhas: ok(escolhas) as DietaEscolha[], agua: ok(agua) as Agua[] }
    },
  })
}
export function useEscolherOpcao(data: string) {
  const qc = useQueryClient()
  const uid = useUid()
  return useMutation({
    mutationFn: async ({ refeicao, opcao }: { refeicao: string; opcao: Opcao }) =>
      ok(await supabase.from('dieta_escolhas').upsert({ user_id: uid, data, refeicao, opcao }, { onConflict: 'user_id,data,refeicao' })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['dieta-dia', data] }),
  })
}
export function useAgua(data: string) {
  const qc = useQueryClient()
  const uid = useUid()
  const invalidar = () => qc.invalidateQueries({ queryKey: ['dieta-dia', data] })
  return {
    adicionar: useMutation({
      mutationFn: async (ml: number) => ok(await supabase.from('agua').insert({ user_id: uid, data, ml })),
      onSuccess: invalidar,
    }),
    desfazer: useMutation({
      mutationFn: async (id: string) => ok(await supabase.from('agua').delete().eq('id', id)),
      onSuccess: invalidar,
    }),
  }
}

// ---------------- Checklist ----------------
export function useChecklist() {
  return useQuery({
    queryKey: ['checklist'],
    queryFn: async () => ok(await supabase.from('checklist').select('*').order('mes').order('ordem')) as ChecklistItem[],
  })
}
export function useChecklistMutacoes() {
  const qc = useQueryClient()
  const uid = useUid()
  const invalidar = () => qc.invalidateQueries({ queryKey: ['checklist'] })
  return {
    alternar: useMutation({
      mutationFn: async ({ id, feito }: { id: string; feito: boolean }) => ok(await supabase.from('checklist').update({ feito }).eq('id', id)),
      onMutate: async ({ id, feito }) => {
        await qc.cancelQueries({ queryKey: ['checklist'] })
        qc.setQueryData<ChecklistItem[]>(['checklist'], (l) => l?.map((i) => (i.id === id ? { ...i, feito } : i)))
      },
      onSettled: invalidar,
    }),
    adicionar: useMutation({
      mutationFn: async ({ mes, texto, ordem }: { mes: number; texto: string; ordem: number }) =>
        ok(await supabase.from('checklist').insert({ user_id: uid, mes, texto, ordem })),
      onSuccess: invalidar,
    }),
    apagar: useMutation({
      mutationFn: async (id: string) => ok(await supabase.from('checklist').delete().eq('id', id)),
      onSuccess: invalidar,
    }),
  }
}

// ---------------- Corridas ----------------
export function useCorridas() {
  return useQuery({
    queryKey: ['corridas'],
    queryFn: async () => ok(await supabase.from('corridas').select('*').order('data', { ascending: false })) as Corrida[],
  })
}
export function useSalvarCorrida() {
  const qc = useQueryClient()
  const uid = useUid()
  return useMutation({
    mutationFn: async (c: Omit<Corrida, 'id'> & { id?: string }) =>
      c.id ? ok(await supabase.from('corridas').update(c).eq('id', c.id)) : ok(await supabase.from('corridas').insert({ ...c, user_id: uid })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['corridas'] }),
  })
}
export function useApagarCorrida() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => ok(await supabase.from('corridas').delete().eq('id', id)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['corridas'] }),
  })
}
