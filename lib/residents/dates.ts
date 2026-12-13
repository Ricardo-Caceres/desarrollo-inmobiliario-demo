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
