import { NavLink, Outlet } from 'react-router-dom'
import { Activity, Dumbbell, House, ListChecks, Utensils } from 'lucide-react'
import { cx } from './ui'

const ABAS = [
  { para: '/', rotulo: 'Início', Icone: House },
  { para: '/treino', rotulo: 'Treino', Icone: Dumbbell },
  { para: '/dieta', rotulo: 'Dieta', Icone: Utensils },
  { para: '/pressao', rotulo: 'Pressão', Icone: Activity },
  { para: '/plano', rotulo: 'Plano', Icone: ListChecks },
]

export function LayoutComNav() {
  return (
    <>
      <main className="mx-auto w-full max-w-[480px] px-5 pb-nav">
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-borda bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-[480px] pb-[env(safe-area-inset-bottom)]">
          {ABAS.map(({ para, rotulo, Icone }) => (
            <NavLink
              key={para}
              to={para}
              end={para === '/'}
              className={({ isActive }) =>
                cx('flex min-h-[64px] flex-1 flex-col items-center justify-center gap-1 text-[13px]', isActive ? 'font-bold text-roxo' : 'text-texto-2')
              }
            >
              <Icone className="size-6" strokeWidth={2} />
              {rotulo}
            </NavLink>
          ))}
        </div>
      </nav>
    </>
  )
}

export function LayoutSimples() {
  return (
    <main className="mx-auto w-full max-w-[480px] px-5 pb-[max(24px,env(safe-area-inset-bottom))]">
      <Outlet />
    </main>
  )
}
