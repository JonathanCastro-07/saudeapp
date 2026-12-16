import { addDias, diffDias, diaSemana } from './datas'
import type { TipoEsteira } from './tipos'

/** Mês do plano (blocos de 4 semanas a partir do início). Antes do início conta como mês 1. */
export function mesDoPlano(inicio: string, hoje: string): number {
  const d = diffDias(hoje, inicio)
  if (d < 0) return 1
  return Math.min(3, Math.floor(d / 28) + 1)
}

export function intervaloDoMes(inicio: string, mes: number): { de: string; ate: string } {
  const de = addDias(inicio, (mes - 1) * 28)
  return { de, ate: addDias(de, 27) }
}

export const TITULO_MES = ['', 'Começar', 'Ganhar ritmo', 'Consolidar']

export function planoComecou(inicio: string, hoje: string) {
  return diffDias(hoje, inicio) >= 0
}

/** Semana do plano de corrida (1 a 12) para uma data. Antes do início, semana 1. */
export function semanaCorrida(inicio: string, data: string): number {
  const d = diffDias(data, inicio)
  if (d < 0) return 1
  return Math.min(12, Math.floor(d / 7) + 1)
}

export const PLANO_CORRIDA: { resumo: string; detalhe: string }[] = [
  { resumo: '8 × 1 min trotando', detalhe: '8 × (1 min trote + 2 min andando)' },
  { resumo: '6 × 2 min trotando', detalhe: '6 × (2 min trote + 2 min andando)' },
  { resumo: '5 × 3 min trotando', detalhe: '5 × (3 min trote + 2 min andando)' },
  { resumo: '4 × 5 min trotando', detalhe: '4 × (5 min trote + 2 min andando)' },
  { resumo: '3 × 8 min trotando', detalhe: '3 × (8 min trote + 2 min andando)' },
  { resumo: '2 × 12 min trotando', detalhe: '2 × (12 min trote + 2 min andando)' },
  { resumo: '15 min contínuos', detalhe: '15 min de trote contínuo' },
  { resumo: '20 min contínuos', detalhe: '20 min de trote contínuo' },
  { resumo: '22 a 25 min', detalhe: '22 a 25 min de trote contínuo' },
  { resumo: '22 a 25 min', detalhe: '22 a 25 min de trote contínuo' },
  { resumo: '28 a 30 min', detalhe: '28 a 30 min de trote contínuo' },
  { resumo: '28 a 30 min', detalhe: '28 a 30 min de trote contínuo' },
]

/** Próximo domingo a partir de hoje (inclusive). */
export const proximoDomingo = (hoje: string) => addDias(hoje, (7 - diaSemana(hoje)) % 7)

export const ESTEIRA_DO_MES: Record<number, { tipo: TipoEsteira; inclinacao: number; velocidade: number; descricao: string }> = {
  1: { tipo: 'caminhada', inclinacao: 4, velocidade: 5.8, descricao: 'Caminhada inclinada (3 a 5%)' },
  2: { tipo: 'alternado', inclinacao: 1, velocidade: 6.5, descricao: 'Alterne 2 min de caminhada e 1 min de trote' },
  3: { tipo: 'trote', inclinacao: 1, velocidade: 7.5, descricao: 'Trote leve' },
}
export const MINUTOS_ESTEIRA = 15

/** Próxima refeição livre (a cada 15 dias a partir do início), hoje inclusive. */
export function proximaRefeicaoLivre(inicio: string, hoje: string): string {
  const d = diffDias(hoje, inicio)
  if (d <= 0) return inicio
  const ciclos = Math.ceil(d / 15)
  return addDias(inicio, ciclos * 15)
}
