// Datas como strings ISO 'AAAA-MM-DD', sempre no horário de Fortaleza.
export const FUSO = 'America/Fortaleza'

const fmtISO = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' })
const fmtHora = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit', hour12: false })

export const DIAS_CURTOS = ['', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
export const DIAS_LONGOS = ['', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo']
export const DIAS_LETRA = ['', 'S', 'T', 'Q', 'Q', 'S', 'S', 'D']
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

/** Data de hoje (ou de um instante) em Fortaleza. */
export function isoDe(instante: Date | string = new Date()): string {
  return fmtISO.format(typeof instante === 'string' ? new Date(instante) : instante)
}
export const hojeISO = () => isoDe(new Date())

/** 'HH:mm' em Fortaleza. */
export function horaDe(instante: Date | string = new Date()): string {
  return fmtHora.format(typeof instante === 'string' ? new Date(instante) : instante)
}

/** Minutos desde a meia-noite em Fortaleza. */
export function minutosAgora(): number {
  const [h, m] = horaDe().split(':').map(Number)
  return h * 60 + m
}

const partes = (iso: string) => iso.split('-').map(Number) as [number, number, number]
const utc = (iso: string) => {
  const [a, m, d] = partes(iso)
  return Date.UTC(a, m - 1, d)
}
const deUtc = (ms: number) => new Date(ms).toISOString().slice(0, 10)

export const addDias = (iso: string, n: number) => deUtc(utc(iso) + n * 86_400_000)
export const diffDias = (a: string, b: string) => Math.round((utc(a) - utc(b)) / 86_400_000)

/** 1 = segunda ... 7 = domingo */
export function diaSemana(iso: string): number {
  const d = new Date(utc(iso)).getUTCDay()
  return d === 0 ? 7 : d
}
export const segundaDa = (iso: string) => addDias(iso, 1 - diaSemana(iso))

export function ddmm(iso: string): string {
  const [, m, d] = partes(iso)
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`
}
export function ddmmaaaa(iso: string): string {
  return `${ddmm(iso)}/${partes(iso)[0]}`
}
export const diaDoMes = (iso: string) => partes(iso)[2]
export const nomeMes = (iso: string) => MESES[partes(iso)[1] - 1]

/** "Quarta, 16 de dezembro" */
export function dataExtensa(iso: string): string {
  return `${DIAS_LONGOS[diaSemana(iso)]}, ${diaDoMes(iso)} de ${nomeMes(iso)}`
}

/** "14 a 20 de dezembro" ou "28/12 a 03/01" */
export function intervaloSemana(segunda: string): string {
  const dom = addDias(segunda, 6)
  if (partes(segunda)[1] === partes(dom)[1]) return `${diaDoMes(segunda)} a ${diaDoMes(dom)} de ${nomeMes(dom)}`
  return `${ddmm(segunda)} a ${ddmm(dom)}`
}

/** "18:30:00" -> "18:30" */
export const hhmm = (t: string | null | undefined) => (t ? t.slice(0, 5) : '')

/** "Hoje", "Ontem" ou "Seg, 14/12" */
export function diaRelativo(iso: string, hoje = hojeISO()): string {
  const d = diffDias(hoje, iso)
  if (d === 0) return 'Hoje'
  if (d === 1) return 'Ontem'
  return `${DIAS_CURTOS[diaSemana(iso)]}, ${ddmm(iso)}`
}

export function saudacao(): string {
  const h = Math.floor(minutosAgora() / 60)
  if (h >= 5 && h < 12) return 'Bom dia'
  if (h >= 12 && h < 18) return 'Boa tarde'
  return 'Boa noite'
}

/** Converte "16/12/2026" ou "2026-12-16" em ISO; devolve null se inválida. */
export function paraISO(texto: string): string | null {
  const t = texto.trim()
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t)
  if (m) return t
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t)
  if (!m) return null
  const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
  return deUtc(utc(iso)) === iso ? iso : null
}

/** Instante ISO (com fuso de Fortaleza) a partir de data + hora locais. */
export const instanteFortaleza = (iso: string, hora: string) => `${iso}T${hora.length === 5 ? hora + ':00' : hora}-03:00`
