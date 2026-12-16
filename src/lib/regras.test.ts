import { describe, expect, it } from 'vitest'
import { classificar, ehCrise, lerPressao, media } from './pressao'
import { mesDoPlano, proximaRefeicaoLivre, semanaCorrida } from './plano'
import { planejarRemarcacao, sugestaoProxima } from './treino'
import { dataExtensa, diaSemana, intervaloSemana, paraISO, segundaDa } from './datas'

describe('pressão', () => {
  it('classifica pela pior entre máxima e mínima', () => {
    expect(classificar(110, 70)).toBe('otima')
    expect(classificar(120, 80)).toBe('normal')
    expect(classificar(129, 84)).toBe('normal')
    expect(classificar(130, 70)).toBe('pre')
    expect(classificar(110, 90)).toBe('estagio1')
    expect(classificar(162, 99)).toBe('estagio2')
    expect(classificar(130, 110)).toBe('estagio3')
    expect(classificar(173, null)).toBe('estagio2')
  })
  it('detecta crise', () => {
    expect(ehCrise(180, 90)).toBe(true)
    expect(ehCrise(150, 110)).toBe(true)
    expect(ehCrise(179, 109)).toBe(false)
  })
  it('lê 12/8, 120/80 e campos separados', () => {
    expect(lerPressao('12/8')).toEqual({ sistolica: 120, diastolica: 80 })
    expect(lerPressao('120/80')).toEqual({ sistolica: 120, diastolica: 80 })
    expect(lerPressao('13', '8,5')).toEqual({ sistolica: 130, diastolica: 85 })
    expect(lerPressao('14')).toEqual({ sistolica: 140, diastolica: null })
    expect(lerPressao('8', '12')).toHaveProperty('erro')
  })
  it('média ignora diastólica vazia', () => {
    expect(media([{ sistolica: 170, diastolica: null }, { sistolica: 130, diastolica: 80 }])).toEqual({ sistolica: 150, diastolica: 80 })
  })
})

describe('plano', () => {
  it('mês e semana da corrida a partir de 04/01/2027', () => {
    expect(mesDoPlano('2027-01-04', '2026-12-16')).toBe(1)
    expect(mesDoPlano('2027-01-04', '2027-02-01')).toBe(2)
    expect(mesDoPlano('2027-01-04', '2027-06-01')).toBe(3)
    expect(semanaCorrida('2027-01-04', '2027-01-10')).toBe(1)
    expect(semanaCorrida('2027-01-04', '2027-01-17')).toBe(2)
    expect(semanaCorrida('2027-01-04', '2028-01-01')).toBe(12)
  })
  it('refeição livre a cada 15 dias a partir de 20/12/2026', () => {
    expect(proximaRefeicaoLivre('2026-12-20', '2026-12-16')).toBe('2026-12-20')
    expect(proximaRefeicaoLivre('2026-12-20', '2026-12-20')).toBe('2026-12-20')
    expect(proximaRefeicaoLivre('2026-12-20', '2026-12-21')).toBe('2027-01-04')
  })
})

describe('datas', () => {
  it('semana começa na segunda', () => {
    expect(diaSemana('2026-12-16')).toBe(3)
    expect(segundaDa('2026-12-20')).toBe('2026-12-14')
    expect(intervaloSemana('2026-12-14')).toBe('14 a 20 de dezembro')
    expect(intervaloSemana('2026-12-28')).toBe('28/12 a 03/01')
    expect(dataExtensa('2026-12-16')).toBe('Quarta, 16 de dezembro')
    expect(paraISO('16/12/2026')).toBe('2026-12-16')
    expect(paraISO('31/02/2026')).toBeNull()
  })
})

describe('treino', () => {
  const halteres = { equipamentos: ['Halteres'] }
  const maquina = { equipamentos: ['Leg press'] }
  it('sugere subir a carga com 12 reps nas 3 séries', () => {
    const s = [12, 12, 12].map((reps) => ({ carga_kg: 18, reps }))
    expect(sugestaoProxima(s, halteres)).toEqual({ carga: 20, reps: 8, subir: true })
    expect(sugestaoProxima(s.map((x) => ({ ...x, carga_kg: 120 })), maquina)?.carga).toBe(125)
    expect(sugestaoProxima([{ carga_kg: 18, reps: 12 }, { carga_kg: 18, reps: 11 }, { carga_kg: 18, reps: 12 }], halteres)?.subir).toBe(false)
  })
  it('empurra os treinos seguintes sem passar do domingo', () => {
    const sessoes = [
      { id: 'qui', data: '2026-12-17', status: 'planejado' as const, movido_de: null },
      { id: 'sex', data: '2026-12-18', status: 'planejado' as const, movido_de: null },
      { id: 'sab', data: '2026-12-19', status: 'movido' as const, movido_de: '2026-12-18' },
      { id: 'dom', data: '2026-12-20', status: 'planejado' as const, movido_de: null },
    ]
    const r = planejarRemarcacao(sessoes, sessoes[1], '2026-12-19', true, '2026-12-20')
    expect(r).toEqual([
      { id: 'sex', data: '2026-12-19', movido_de: '2026-12-18', status: 'movido' },
      { id: 'sab', data: '2026-12-20', movido_de: '2026-12-18', status: 'movido' },
    ])
    expect(planejarRemarcacao(sessoes, sessoes[0], '2026-12-18', false, '2026-12-20')).toHaveLength(1)
  })
})
