const fmt1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
const fmt0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

/** 76.5 -> "76,5"; 3000 -> "3.000" */
export const num = (n: number | null | undefined, casas: 0 | 1 = 1) =>
  n == null || Number.isNaN(n) ? '—' : (casas === 0 ? fmt0 : fmt1).format(n)

/** Lê "76,5" ou "76.5". Vazio vira null. */
export function lerNumero(texto: string): number | null {
  const t = texto.trim().replace(/\s/g, '').replace(',', '.')
  if (t === '') return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

export const sinal = (n: number, casas: 0 | 1 = 1) => (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n), casas)
