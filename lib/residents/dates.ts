// Fechas locales como clave 'YYYY-MM-DD'; sin zonas horarias ni dependencias.

const pad = (n: number) => String(n).padStart(2, '0')

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function keyToDate(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(key: string, days: number): string {
  const date = keyToDate(key)
  date.setDate(date.getDate() + days)
  return toDateKey(date)
}

export function minutesToTime(minutes: number): string {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

/** Instante local de una fecha y minuto del día. */
export function dateTimeAt(key: string, minute: number): Date {
  const date = keyToDate(key)
  date.setMinutes(minute)
  return date
}

/** Periodo 'YYYY-MM' de una fecha 'YYYY-MM-DD'. */
export function toPeriod(key: string): string {
  return key.slice(0, 7)
}

/** Suma meses a una fecha; si el día no existe en el mes destino, usa el último (31 ene + 1 mes = 28/29 feb). */
export function addMonths(key: string, months: number): string {
  const [y, m, d] = key.split('-').map(Number)
  const lastDay = new Date(y, m - 1 + months + 1, 0).getDate()
  return toDateKey(new Date(y, m - 1 + months, Math.min(d, lastDay)))
}

/** Último día ('YYYY-MM-DD') de un periodo 'YYYY-MM'. */
export function endOfMonth(period: string): string {
  const [y, m] = period.split('-').map(Number)
  return toDateKey(new Date(y, m, 0))
}

export function shiftPeriod(period: string, months: number): string {
  return toPeriod(addMonths(`${period}-01`, months))
}
