import { forwardRef, useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'
import { Check, ChevronLeft, Loader2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export function Card({ className, children, onClick }: { className?: string; children: ReactNode; onClick?: () => void }) {
  return (
    <div onClick={onClick} className={cx('rounded-[20px] border border-borda bg-card p-4', onClick && 'cursor-pointer', className)}>
      {children}
    </div>
  )
}

type Variante = 'primario' | 'branco' | 'secundario' | 'fantasma' | 'perigo'
const VARIANTES: Record<Variante, string> = {
  primario: 'bg-degrade text-white',
  branco: 'bg-white text-roxo-texto',
  secundario: 'border border-borda-forte bg-transparent text-white',
  fantasma: 'bg-transparent text-roxo-claro',
  perigo: 'bg-alerta-fundo text-alerta-texto',
}

export const Botao = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; carregando?: boolean; tamanho?: 'md' | 'sm' }>(
  function Botao({ variante = 'primario', carregando, tamanho = 'md', className, children, disabled, ...rest }, ref) {
    return (
      <button
        ref={ref}
        disabled={disabled || carregando}
        className={cx(
          'inline-flex select-none items-center justify-center gap-2 font-bold transition active:scale-[0.98] disabled:opacity-50',
          tamanho === 'md' ? 'min-h-[52px] rounded-2xl px-5 text-[17px]' : 'min-h-[44px] rounded-full px-4 text-[15px]',
          VARIANTES[variante],
          className,
        )}
        {...rest}
      >
        {carregando && <Loader2 className="size-5 animate-spin" />}
        {children}
      </button>
    )
  },
)

export function BotaoIcone({ className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={cx('grid size-11 shrink-0 place-items-center rounded-full bg-card-2 text-white transition active:scale-95', className)} {...rest}>
      {children}
    </button>
  )
}

export function Chip({ ativo, tom = 'roxo', className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { ativo?: boolean; tom?: 'roxo' | 'alerta' }) {
  return (
    <button
      type="button"
      className={cx(
        'min-h-[44px] rounded-full border px-4 text-[16px] font-medium transition active:scale-95',
        ativo
          ? tom === 'alerta'
            ? 'border-alerta bg-alerta-fundo font-bold text-alerta-texto'
            : 'border-transparent bg-degrade font-bold text-white'
          : 'border-borda-forte text-white',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}

/** Etiqueta pequena (equipamentos) */
export function Etiqueta({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-3 py-1 text-[14px] text-white', className)}>{children}</span>
}

export type Tom = 'sucesso' | 'alerta' | 'aviso' | 'livre' | 'neutro' | 'roxo'
const TONS: Record<Tom, string> = {
  sucesso: 'bg-sucesso-fundo text-sucesso',
  alerta: 'bg-alerta-fundo text-alerta-texto',
  aviso: 'bg-livre-fundo text-livre',
  livre: 'bg-livre-fundo text-livre',
  neutro: 'bg-white/[0.08] text-texto-2',
  roxo: 'bg-roxo/20 text-roxo-claro',
}
export function Selo({ tom = 'neutro', children, className }: { tom?: Tom; children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex shrink-0 items-center rounded-full px-3 py-1 text-[14px] font-bold', TONS[tom], className)}>{children}</span>
}

export function Caixa({ marcada, onChange, rotulo, className }: { marcada: boolean; onChange: (v: boolean) => void; rotulo: string; className?: string }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={marcada}
      aria-label={rotulo}
      onClick={(e) => {
        e.stopPropagation()
        onChange(!marcada)
      }}
      className={cx('grid size-11 shrink-0 place-items-center', className)}
    >
      <span className={cx('grid size-7 place-items-center rounded-md border-2 transition', marcada ? 'border-roxo bg-roxo' : 'border-white/30 bg-white')}>
        {marcada && <Check className="size-5 text-white" strokeWidth={3} />}
      </span>
    </button>
  )
}

export function Barra({ valor, cor = 'bg-roxo-claro', fundo = 'bg-white/10', className }: { valor: number; cor?: string; fundo?: string; className?: string }) {
  return (
    <div className={cx('h-2 overflow-hidden rounded-full', fundo, className)}>
      <div className={cx('h-full rounded-full transition-all', cor)} style={{ width: `${Math.max(0, Math.min(1, valor)) * 100}%` }} />
    </div>
  )
}

export function Cabecalho({ titulo, voltar, direita }: { titulo: string; voltar?: string | true; direita?: ReactNode }) {
  const nav = useNavigate()
  return (
    <header className="flex items-center gap-3 pb-4 pt-seguro">
      {voltar && (
        <BotaoIcone aria-label="Voltar" onClick={() => (voltar === true ? nav(-1) : nav(voltar))}>
          <ChevronLeft className="size-6" />
        </BotaoIcone>
      )}
      <h1 className="flex-1 truncate text-[28px] font-extrabold leading-tight">{titulo}</h1>
      {direita}
    </header>
  )
}

export const Campo = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { rotulo?: string; grande?: boolean }>(function Campo(
  { rotulo, grande, className, id, ...rest },
  ref,
) {
  const input = (
    <input
      ref={ref}
      id={id}
      className={cx(
        'w-full rounded-2xl border border-borda-forte bg-transparent text-center font-bold text-white outline-none placeholder:font-normal placeholder:text-white/25 focus:border-roxo focus:bg-roxo-fundo',
        grande ? 'h-16 text-[32px]' : 'h-14 text-[20px]',
        className,
      )}
      {...rest}
    />
  )
  if (!rotulo) return input
  return (
    <label className="block">
      <span className="mb-2 block text-[13px] font-bold uppercase tracking-wide text-texto-2">{rotulo}</span>
      {input}
    </label>
  )
})

export function Folha({ aberta, onFechar, children, titulo, subtitulo }: { aberta: boolean; onFechar: () => void; children: ReactNode; titulo?: string; subtitulo?: string }) {
  useEffect(() => {
    if (!aberta) return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onFechar()
    document.addEventListener('keydown', esc)
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', esc)
      document.body.style.overflow = antes
    }
  }, [aberta, onFechar])
  if (!aberta) return null
  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/70 [animation:aparecer_.2s]" onClick={onFechar} />
      <div className="relative mx-auto max-h-[92dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[28px] bg-card px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-3 [animation:subir_.25s_ease-out]">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-white/20" />
        {titulo && <h2 className="text-[26px] font-extrabold leading-tight">{titulo}</h2>}
        {subtitulo && <p className="mb-4 mt-1 text-[16px] text-texto-2">{subtitulo}</p>}
        {children}
      </div>
    </div>
  )
}

export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-texto-2">
      <Loader2 className="size-5 animate-spin" /> {texto}
    </div>
  )
}

export function Erro({ erro }: { erro: unknown }) {
  if (!erro) return null
  return <p className="rounded-2xl bg-alerta-fundo p-4 text-[15px] text-alerta-texto">Algo deu errado: {erro instanceof Error ? erro.message : String(erro)}</p>
}

export function Rotulo({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx('text-[15px] font-bold text-texto-2', className)}>{children}</p>
}
