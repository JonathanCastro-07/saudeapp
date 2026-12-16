import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

type Auth = { sessao: Session | null; carregando: boolean; userId: string | null }
const Ctx = createContext<Auth>({ sessao: null, carregando: true, userId: null })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>(null)
  const [carregando, setCarregando] = useState(true)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSessao(data.session)
      setCarregando(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSessao(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return <Ctx.Provider value={{ sessao, carregando, userId: sessao?.user.id ?? null }}>{children}</Ctx.Provider>
}

export const useAuth = () => useContext(Ctx)

/** id do usuário logado (as telas internas só aparecem com sessão). */
export function useUid(): string {
  const { userId } = useAuth()
  if (!userId) throw new Error('Sem sessão')
  return userId
}
