import { type Locale, toIntlLocale } from '@/i18n/config'
import { keyToDate, minutesToTime } from './dates'

export function formatDateKey(key: string, locale: Locale, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(toIntlLocale(locale), options).format(keyToDate(key))
}

export function formatMxn(amount: number, locale: Locale): string {
  return new Intl.NumberFormat(toIntlLocale(locale), { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(amount)
}

/** Importe en centavos de MXN, siempre con dos decimales. */
export function formatCents(cents: number, locale: Locale): string {
  return new Intl.NumberFormat(toIntlLocale(locale), { style: 'currency', currency: 'MXN' }).format(cents / 100)
}

export function timeRange(startMinute: number, endMinute: number): string {
  return `${minutesToTime(startMinute)}–${minutesToTime(endMinute)}`
}

/** Formatea un instante ISO en la zona local. */
export function formatInstant(iso: string, locale: Locale, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(toIntlLocale(locale), options).format(new Date(iso))
}

/** Periodo 'YYYY-MM' como mes y año ("junio de 2026"). */
export function formatPeriod(period: string, locale: Locale): string {
  return formatDateKey(`${period}-01`, locale, { month: 'long', year: 'numeric' })
}
