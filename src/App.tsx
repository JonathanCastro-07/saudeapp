import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import { usePerfil } from './hooks/usePerfil'
import { supabaseConfigurado } from './lib/supabase'
import { Carregando, Erro } from './components/ui'
import { LayoutComNav, LayoutSimples } from './components/Layout'
import Login from './pages/Login'
const Inicio = lazy(() => import('./pages/Inicio'))
const TreinosSemana = lazy(() => import('./pages/TreinosSemana'))
const TreinoDoDia = lazy(() => import('./pages/TreinoDoDia'))
const EditarRotina = lazy(() => import('./pages/EditarRotina'))
const Dieta = lazy(() => import('./pages/Dieta'))
const PressaoPagina = lazy(() => import('./pages/Pressao'))
const Medidas = lazy(() => import('./pages/Medidas'))
const Cargas = lazy(() => import('./pages/Cargas'))
const Plano = lazy(() => import('./pages/Plano'))

export default function App() {
  const { sessao, carregando } = useAuth()
  if (!supabaseConfigurado) return <SemConfiguracao />
  if (carregando) return <Carregando />
  if (!sessao) return <Login />
  return <AppLogado />
}

function AppLogado() {
  const perfil = usePerfil()
  if (perfil.isPending) return <Carregando texto="Preparando seus dados…" />
  if (perfil.error) return <div className="p-5"><Erro erro={perfil.error} /></div>
  return (
    <Suspense fallback={<Carregando />}>
    <Routes>
      <Route element={<LayoutComNav />}>
        <Route path="/" element={<Inicio />} />
        <Route path="/treino" element={<TreinosSemana />} />
        <Route path="/dieta" element={<Dieta />} />
        <Route path="/pressao" element={<PressaoPagina />} />
        <Route path="/plano" element={<Plano />} />
      </Route>
      <Route element={<LayoutSimples />}>
        <Route path="/treino/sessao/:id" element={<TreinoDoDia />} />
        <Route path="/treino/rotina" element={<EditarRotina />} />
        <Route path="/treino/cargas" element={<Cargas />} />
        <Route path="/medidas" element={<Medidas />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  )
}

function SemConfiguracao() {
  return (
    <div className="mx-auto max-w-[480px] space-y-3 p-6 pt-16">
      <h1 className="text-[28px] font-extrabold">Falta configurar o Supabase</h1>
      <p className="text-texto-2">
        Copie o arquivo <code>.env.example</code> para <code>.env</code> e preencha <code>VITE_SUPABASE_URL</code> e{' '}
        <code>VITE_SUPABASE_ANON_KEY</code>. Na Vercel, cadastre as mesmas variáveis em Settings → Environment Variables.
      </p>
    </div>
  )
}
