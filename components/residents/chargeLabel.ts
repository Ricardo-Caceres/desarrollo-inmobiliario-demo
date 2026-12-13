import type { Locale } from '@/i18n/config'
import { formatPeriod } from '@/lib/residents/format'
import type { Charge, ChargeConcept } from '@/lib/residents/schema'

/** Descripción del cargo (o su concepto) y el periodo: "Cuota de mantenimiento · junio de 2026". */
export function chargeLabel(charge: Charge, locale: Locale, concepts: Record<ChargeConcept, string>): string {
  return `${charge.description?.[locale] ?? concepts[charge.concept]} · ${formatPeriod(charge.period, locale)}`
}
