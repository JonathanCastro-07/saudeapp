import { addDias, diffDias } from './datas'
import type { Esteira, Exercicio, Rotina, Serie, Sessao } from './tipos'

export const DESCANSO_SEGUNDOS = 90

/** Halteres e barra sobem 2 kg; máquinas e polias sobem 5 kg. */
export function incrementoCarga(ex: Pick<Exercicio, 'equipamentos'>): number {
  return ex.equipamentos.some((e) => /halter|barra/i.test(e)) ? 2 : 5
}

/**
 * Meta da próxima vez: se todas as séries do último treino tiveram 12 repetições (ou mais),
 * sugere subir a carga; senão repete a maior carga.
 */
export function sugestaoProxima(
  ultimas: Pick<Serie, 'carga_kg' | 'reps'>[],
  ex: Pick<Exercicio, 'equipamentos'>,
  repsMax = 12,
  seriesPrevistas = 3,
): { carga: number; reps: number; subir: boolean } | null {
  const validas = ultimas.filter((s) => s.carga_kg != null && s.reps != null)
  if (validas.length === 0) return null
  const carga = Math.max(...validas.map((s) => s.carga_kg as number))
  const subir = validas.length >= seriesPrevistas && validas.every((s) => (s.reps as number) >= repsMax)
  return subir ? { carga: carga + incrementoCarga(ex), reps: 8, subir } : { carga, reps: repsMax, subir }
}

export type Atualizacao = { id: string; data: string; movido_de: string | null; status: Sessao['status'] }

/**
 * Remarca uma sessão. Com "empurrar", os treinos seguintes ainda não feitos da mesma semana
 * andam um dia para a frente, sem passar do domingo daquela semana.
 */
export function planejarRemarcacao(
  sessoes: Pick<Sessao, 'id' | 'data' | 'status' | 'movido_de'>[],
  alvo: Pick<Sessao, 'id' | 'data' | 'movido_de'>,
  novaData: string,
  empurrar: boolean,
  domingo: string,
): Atualizacao[] {
  const out: Atualizacao[] = [
    { id: alvo.id, data: novaData, movido_de: alvo.movido_de ?? alvo.data, status: 'movido' },
  ]
  if (!empurrar) return out
  const seguintes = sessoes
    .filter((s) => s.id !== alvo.id && (s.status === 'planejado' || s.status === 'movido'))
    .filter((s) => diffDias(s.data, alvo.data) > 0 && diffDias(s.data, domingo) <= 0)
    .sort((a, b) => diffDias(a.data, b.data))
  for (const s of seguintes) {
    const data = diffDias(addDias(s.data, 1), domingo) > 0 ? domingo : addDias(s.data, 1)
    if (data !== s.data) out.push({ id: s.id, data, movido_de: s.movido_de ?? s.data, status: 'movido' })
  }
  return out
}

// ---------------------------------------------------------------------------
// Lista de exercícios de uma sessão (rotina + trocas + extras) e progresso
// ---------------------------------------------------------------------------

export type ItemSessao = { exercicioId: string; original: string; series: number; repsMin: number; repsMax: number; extra: boolean }

export function exerciciosDaSessao(sessao: Pick<Sessao, 'trocas' | 'extras' | 'juntado_com'>, rotina: Rotina | undefined): ItemSessao[] {
  const curta = sessao.juntado_com != null
  const base = [...(rotina?.rotina_exercicios ?? [])]
    .sort((a, b) => a.ordem - b.ordem)
    .map((re) => ({
      exercicioId: sessao.trocas?.[re.exercicio_id] ?? re.exercicio_id,
      original: re.exercicio_id,
      series: curta ? Math.min(2, re.series) : re.series,
      repsMin: re.reps_min,
      repsMax: re.reps_max,
      extra: false,
    }))
  const extras = (sessao.extras ?? []).map((id) => ({ exercicioId: id, original: id, series: curta ? 2 : 3, repsMin: 8, repsMax: 12, extra: true }))
  return [...base, ...extras]
}

export function exercicioFeito(item: ItemSessao, series: Pick<Serie, 'exercicio_id' | 'feita'>[]): boolean {
  return series.filter((s) => s.exercicio_id === item.exercicioId && s.feita).length >= item.series
}

/** Progresso: exercícios concluídos + esteira (ex.: 3 de 6). */
export function progressoSessao(
  sessao: Pick<Sessao, 'id' | 'trocas' | 'extras' | 'juntado_com'>,
  rotina: Rotina | undefined,
  series: Pick<Serie, 'sessao_id' | 'exercicio_id' | 'feita'>[],
  esteira: Pick<Esteira, 'feita'> | undefined,
): { feitos: number; total: number } {
  const itens = exerciciosDaSessao(sessao, rotina)
  const doSessao = series.filter((s) => s.sessao_id === sessao.id)
  const feitos = itens.filter((i) => exercicioFeito(i, doSessao)).length + (esteira?.feita ? 1 : 0)
  return { feitos, total: itens.length + 1 }
}

/** Nome curto do equipamento para os chips do card ("Polia alta" -> "Polia"). */
export const equipamentoCurto = (e: string) => e.split(/[ /]/)[0]
