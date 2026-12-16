import type { Pressao } from './tipos'

export type Nivel = 'otima' | 'normal' | 'pre' | 'estagio1' | 'estagio2' | 'estagio3'

export const NIVEIS: Record<Nivel, { rotulo: string; tom: 'sucesso' | 'alerta' | 'aviso' }> = {
  otima: { rotulo: 'Ótima', tom: 'sucesso' },
  normal: { rotulo: 'Normal', tom: 'sucesso' },
  pre: { rotulo: 'Pré-hipertensão', tom: 'aviso' },
  estagio1: { rotulo: 'Estágio 1', tom: 'alerta' },
  estagio2: { rotulo: 'Estágio 2', tom: 'alerta' },
  estagio3: { rotulo: 'Estágio 3', tom: 'alerta' },
}

const ORDEM: Nivel[] = ['otima', 'normal', 'pre', 'estagio1', 'estagio2', 'estagio3']

function nivelSis(s: number): Nivel {
  if (s >= 180) return 'estagio3'
  if (s >= 160) return 'estagio2'
  if (s >= 140) return 'estagio1'
  if (s >= 130) return 'pre'
  if (s >= 120) return 'normal'
  return 'otima'
}
function nivelDia(d: number): Nivel {
  if (d >= 110) return 'estagio3'
  if (d >= 100) return 'estagio2'
  if (d >= 90) return 'estagio1'
  if (d >= 85) return 'pre'
  if (d >= 80) return 'normal'
  return 'otima'
}

/** Diretriz Brasileira de Hipertensão 2020: vale a pior entre máxima e mínima. */
export function classificar(sistolica: number, diastolica: number | null): Nivel {
  const a = nivelSis(sistolica)
  if (diastolica == null) return a
  const b = nivelDia(diastolica)
  return ORDEM.indexOf(a) >= ORDEM.indexOf(b) ? a : b
}

/** Crise hipertensiva: máxima ≥ 180 ou mínima ≥ 110. */
export const ehCrise = (sistolica: number, diastolica: number | null) => sistolica >= 180 || (diastolica ?? 0) >= 110

/** Aceita "12" (cmHg) ou "120" (mmHg), também "12,5". */
function paraMmHg(v: string): number | null {
  const t = v.trim().replace(',', '.')
  if (t === '') return null
  const n = Number(t)
  if (!Number.isFinite(n) || n <= 0) return null
  return Math.round(n < 30 ? n * 10 : n)
}

/**
 * Lê máxima e mínima. Aceita "12/8" ou "120/80" no primeiro campo, ou cada valor em seu campo.
 * A mínima é opcional.
 */
export function lerPressao(maxima: string, minima = ''): { sistolica: number; diastolica: number | null } | { erro: string } {
  let a = maxima
  let b = minima
  if (a.includes('/') || a.includes('x')) [a, b = ''] = a.split(/[/x]/)
  const sistolica = paraMmHg(a)
  if (sistolica == null) return { erro: 'Digite a máxima, por exemplo 12 ou 120.' }
  const diastolica = b.trim() === '' ? null : paraMmHg(b)
  if (b.trim() !== '' && diastolica == null) return { erro: 'Mínima inválida.' }
  if (sistolica < 60 || sistolica > 260) return { erro: 'Máxima fora do esperado (60 a 260 mmHg).' }
  if (diastolica != null && (diastolica < 30 || diastolica > 160)) return { erro: 'Mínima fora do esperado (30 a 160 mmHg).' }
  if (diastolica != null && diastolica >= sistolica) return { erro: 'A mínima precisa ser menor que a máxima.' }
  return { sistolica, diastolica }
}

/** Média das medições; diastólicas vazias são ignoradas. */
export function media(lista: Pick<Pressao, 'sistolica' | 'diastolica'>[]): { sistolica: number; diastolica: number | null } | null {
  if (lista.length === 0) return null
  const s = lista.reduce((t, p) => t + p.sistolica, 0) / lista.length
  const ds = lista.filter((p) => p.diastolica != null)
  const d = ds.length ? ds.reduce((t, p) => t + (p.diastolica as number), 0) / ds.length : null
  return { sistolica: Math.round(s), diastolica: d == null ? null : Math.round(d) }
}

export const fmtPar = (m: { sistolica: number; diastolica: number | null } | null) =>
  m ? `${m.sistolica}/${m.diastolica ?? '—'}` : '—'

/** Exibição curta como no aparelho: 110/80 -> "11/8" */
export const fmtCurto = (s: number, d: number | null) => `${fmtCm(s)}/${d == null ? '—' : fmtCm(d)}`
const fmtCm = (n: number) => (n % 10 === 0 ? String(n / 10) : (n / 10).toFixed(1).replace('.', ','))

export const ETIQUETAS: { id: string; rotulo: string }[] = [
  { id: 'crise', rotulo: 'Crise' },
  { id: 'cafe', rotulo: 'Café' },
  { id: 'pos_treino', rotulo: 'Pós-treino' },
  { id: 'pos_banho', rotulo: 'Pós-banho' },
  { id: 'alcool', rotulo: 'Álcool' },
  { id: 'dormi_mal', rotulo: 'Dormi mal' },
]
export const rotuloEtiqueta = (id: string) => ETIQUETAS.find((e) => e.id === id)?.rotulo ?? id

export const ROTULO_APARELHO: Record<string, string> = { pulso: 'pulso', braco: 'braço', nao_informado: 'sem aparelho' }
