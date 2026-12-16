import { useState, type FormEvent } from 'react'
import { supabase } from '@/lib/supabase'
import { Botao } from '@/components/ui'

export default function Login() {
  const [modo, setModo] = useState<'entrar' | 'criar'>('entrar')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [msg, setMsg] = useState<{ tipo: 'erro' | 'ok'; texto: string } | null>(null)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setMsg(null)
    setCarregando(true)
    try {
      if (modo === 'entrar') {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
        if (error) throw error
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password: senha, options: { data: { nome: nome.trim() } } })
        if (error) throw error
        if (!data.session) setMsg({ tipo: 'ok', texto: 'Conta criada. Confirme pelo link enviado ao seu e-mail e depois entre.' })
      }
    } catch (err) {
      setMsg({ tipo: 'erro', texto: traduzir(err instanceof Error ? err.message : String(err)) })
    } finally {
      setCarregando(false)
    }
  }

  const campo = 'h-14 w-full rounded-2xl border border-borda-forte bg-card px-4 text-[17px] outline-none focus:border-roxo'
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center px-6 pt-seguro">
      <div className="mb-8">
        <img src="/icons/icon.svg" alt="" className="mb-5 size-16" />
        <h1 className="text-[34px] font-extrabold leading-tight">Em Dia</h1>
        <p className="mt-1 text-[17px] text-texto-2">Treino, dieta, pressão e medidas.</p>
      </div>
      <form onSubmit={enviar} className="space-y-3">
        {modo === 'criar' && <input className={campo} placeholder="Seu nome" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="given-name" required />}
        <input className={campo} type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        <input
          className={campo}
          type="password"
          placeholder="Senha (mínimo 8 caracteres)"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
          minLength={modo === 'criar' ? 8 : undefined}
          required
        />
        {msg && <p className={msg.tipo === 'erro' ? 'rounded-2xl bg-alerta-fundo p-3 text-alerta-texto' : 'rounded-2xl bg-sucesso-fundo p-3 text-sucesso'}>{msg.texto}</p>}
        <Botao type="submit" carregando={carregando} className="w-full">
          {modo === 'entrar' ? 'Entrar' : 'Criar conta'}
        </Botao>
      </form>
      <button className="mt-6 min-h-[44px] text-[16px] text-roxo-claro" onClick={() => { setModo(modo === 'entrar' ? 'criar' : 'entrar'); setMsg(null) }}>
        {modo === 'entrar' ? 'Primeira vez? Criar conta' : 'Já tenho conta. Entrar'}
      </button>
    </main>
  )
}

function traduzir(m: string): string {
  if (/invalid login credentials/i.test(m)) return 'E-mail ou senha incorretos.'
  if (/email not confirmed/i.test(m)) return 'Confirme seu e-mail pelo link enviado antes de entrar.'
  if (/already registered/i.test(m)) return 'Esse e-mail já tem conta. Use "Entrar".'
  if (/password/i.test(m)) return 'Senha fraca: use pelo menos 8 caracteres.'
  return m
}
