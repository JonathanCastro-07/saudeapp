import { useQuery } from '@tanstack/react-query'
import { ok, supabase } from '@/lib/supabase'
import type { Perfil } from '@/lib/tipos'
import { useAuth } from './useAuth'

/**
 * Lê o perfil. No primeiro acesso ele ainda não existe: chama popular_dados_iniciais()
 * (definida em supabase/seed.sql), que cria o perfil e todos os dados iniciais.
 */
export function usePerfil() {
  const { sessao } = useAuth()
  return useQuery({
    queryKey: ['perfil', sessao?.user.id],
    enabled: !!sessao,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<Perfil> => {
      const atual = ok(await supabase.from('perfil').select('*').maybeSingle()) as Perfil | null
      if (atual) return atual
      const nome = (sessao?.user.user_metadata?.nome as string | undefined) ?? ''
      ok(await supabase.rpc('popular_dados_iniciais', { p_nome: nome }))
      return ok(await supabase.from('perfil').select('*').single()) as Perfil
    },
  })
}

/** Perfil já carregado (as telas internas só renderizam depois dele). */
export function usePerfilPronto(): Perfil {
  const { data } = usePerfil()
  if (!data) throw new Error('Perfil não carregado')
  return data
}
