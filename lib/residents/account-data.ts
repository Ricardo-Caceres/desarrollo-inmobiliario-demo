import { endOfMonth, shiftPeriod, toDateKey, toPeriod } from './dates'
import type { Charge, Payment } from './schema'

// Misma convención que seedState: nada se persiste y todo es relativo a `now`.

/** Cuota mensual y fondo de reserva, en centavos de MXN. */
export const MAINTENANCE_CENTS = 685_000
export const RESERVE_FUND_CENTS = 90_000
export const EXTRAORDINARY_CENTS = 1_200_000
const HISTORY_MONTHS = 6

/** Datos de pago ficticios de la administración; no corresponden a ninguna cuenta real. */
export const PAYMENT_INSTRUCTIONS = {
  clabe: '000000000000000000',
  speiReference: 'ORV-T1001',
  oxxoReference: '0000 0000 0000 0000',
} as const

const chargesOf = (period: string): Charge[] => [
  { id: `chg-${period}-maintenance`, period, concept: 'maintenance', amount: MAINTENANCE_CENTS, dueDate: endOfMonth(period) },
  { id: `chg-${period}-reserveFund`, period, concept: 'reserveFund', amount: RESERVE_FUND_CENTS, dueDate: endOfMonth(period) },
]

/** Cargos de los últimos 6 meses y el actual, más una cuota extraordinaria que vence en 3 meses. */
export function seedCharges(now: Date): Charge[] {
  const current = toPeriod(toDateKey(now))
  const monthly = Array.from({ length: HISTORY_MONTHS + 1 }, (_, i) => chargesOf(shiftPeriod(current, i - HISTORY_MONTHS))).flat()
  return [
    ...monthly,
    {
      id: `chg-${current}-extraordinary`,
      period: current,
      concept: 'extraordinary',
      description: { en: 'Roof waterproofing', es: 'Impermeabilización de azotea' },
      amount: EXTRAORDINARY_CENTS,
      dueDate: endOfMonth(shiftPeriod(current, 3)),
    },
  ]
}

/** Pagos de ejemplo: todos los meses anteriores al pasado se pagaron el día 10; el mes pasado queda vencido. */
export function seedPayments(now: Date): Payment[] {
  const current = toPeriod(toDateKey(now))
  return Array.from({ length: HISTORY_MONTHS - 1 }, (_, i) => {
    const period = shiftPeriod(current, i - HISTORY_MONTHS)
    const [y, m] = period.split('-').map(Number)
    return {
      id: `seed-pay-${period}`,
      chargeIds: chargesOf(period).map((c) => c.id),
      amount: MAINTENANCE_CENTS + RESERVE_FUND_CENTS,
      paidAt: new Date(y, m - 1, 10, 12, 0).toISOString(),
      method: 'spei',
      reference: `SPEI-${period.replace('-', '')}`,
      receiptNumber: `REC-${y}-${period.replace('-', '')}`,
    }
  })
}
