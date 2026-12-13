import { addMonths, toDateKey } from './dates'
import type { Charge, Payment, PaymentMethod } from './schema'

/** Recargo por mora: 2 % mensual del monto vencido, por mes o fracción (reglamento interno). Solo informativo. */
export const LATE_FEE_RATE = 0.02

export type ChargeStatus = 'paid' | 'pending' | 'overdue'
export type AccountSummary = {
  /** Centavos por pagar (pendientes + vencidos); no incluye recargos. */
  balance: number
  overdue: number
  /** Recargos estimados de lo vencido; aparte del saldo. */
  lateFees: number
  nextDue: { date: string; amount: number } | null
  /** Pagado en el año calendario de `now`. */
  paidThisYear: number
}
export type Movement = {
  id: string
  date: string
  kind: 'charge' | 'payment'
  /** Cargo (+) o pago (−), en centavos. */
  amount: number
  /** Saldo corriente tras el movimiento. */
  balance: number
  charge?: Charge
  payment?: Payment
}
export type PayError = 'empty' | 'unknown' | 'alreadyPaid'
export type PayResult = { ok: true; payment: Payment } | { ok: false; error: PayError }

const PREFIX: Record<PaymentMethod, string> = { card: 'SIM', spei: 'SPEI', oxxo: 'OXXO' }

const sum = (items: { amount: number }[]) => items.reduce((total, item) => total + item.amount, 0)
const paidIds = (payments: Payment[]) => new Set(payments.flatMap((p) => p.chargeIds))

/** Vencido si la fecha límite ya pasó (el mismo día de la fecha límite aún es pendiente). */
export function chargeStatus(charge: Charge, payments: Payment[], now: Date): ChargeStatus {
  if (paidIds(payments).has(charge.id)) return 'paid'
  return charge.dueDate < toDateKey(now) ? 'overdue' : 'pending'
}

/** Meses o fracción de mes transcurridos desde la fecha límite; 0 si aún no vence. */
export function overdueMonths(dueDate: string, now: Date): number {
  const today = toDateKey(now)
  if (today <= dueDate) return 0
  let months = 0
  while (addMonths(dueDate, months) < today) months++
  return months
}

/** Recargo en centavos (redondeado) de un cargo vencido. Los recargos no generan recargos. */
export function lateFee(charge: Charge, now: Date): number {
  if (charge.concept === 'lateFee') return 0
  return Math.round(charge.amount * LATE_FEE_RATE * overdueMonths(charge.dueDate, now))
}

/** Cargos 'lateFee' derivados de lo vencido sin pagar; informativos, no se guardan ni se pagan. */
export function lateFeeCharges(charges: Charge[], payments: Payment[], now: Date): Charge[] {
  const today = toDateKey(now)
  return charges.flatMap((charge) => {
    const amount = chargeStatus(charge, payments, now) === 'overdue' ? lateFee(charge, now) : 0
    if (amount <= 0) return []
    return [
      {
        id: `late-${charge.id}`,
        period: charge.period,
        concept: 'lateFee' as const,
        description: { en: 'Late fee (2% per month)', es: 'Recargo por mora (2 % mensual)' },
        amount,
        dueDate: today,
      },
    ]
  })
}

export function accountSummary(charges: Charge[], payments: Payment[], now: Date): AccountSummary {
  const unpaid = charges.filter((c) => chargeStatus(c, payments, now) !== 'paid')
  const overdue = unpaid.filter((c) => c.dueDate < toDateKey(now))
  const upcoming = unpaid.filter((c) => c.dueDate >= toDateKey(now)).sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  const nextDate = upcoming[0]?.dueDate
  const year = now.getFullYear()
  return {
    balance: sum(unpaid),
    overdue: sum(overdue),
    lateFees: sum(lateFeeCharges(charges, payments, now)),
    nextDue: nextDate ? { date: nextDate, amount: sum(upcoming.filter((c) => c.dueDate === nextDate)) } : null,
    paidThisYear: sum(payments.filter((p) => new Date(p.paidAt).getFullYear() === year)),
  }
}

/** Movimientos por fecha (cargo al inicio del periodo, pago el día que se hizo) con saldo corriente. */
export function statement(charges: Charge[], payments: Payment[]): Movement[] {
  const entries = [
    ...charges.map((charge) => ({ id: charge.id, date: `${charge.period}-01`, kind: 'charge' as const, amount: charge.amount, charge })),
    ...payments.map((payment) => ({
      id: payment.id,
      date: toDateKey(new Date(payment.paidAt)),
      kind: 'payment' as const,
      amount: -payment.amount,
      payment,
    })),
  ].sort((a, b) => a.date.localeCompare(b.date) || (a.kind === b.kind ? a.id.localeCompare(b.id) : a.kind === 'charge' ? -1 : 1))
  let balance = 0
  return entries.map((entry) => ({ ...entry, balance: (balance += entry.amount) }))
}

/** Construye el pago simulado de los cargos dados; `idGen` aporta el identificador único del folio. */
export function payCharges(
  charges: Charge[],
  payments: Payment[],
  chargeIds: string[],
  method: PaymentMethod,
  now: Date,
  idGen: () => string,
): PayResult {
  const ids = [...new Set(chargeIds)]
  if (ids.length === 0) return { ok: false, error: 'empty' }
  const chosen = ids.map((id) => charges.find((c) => c.id === id))
  if (chosen.some((c) => !c || c.concept === 'lateFee')) return { ok: false, error: 'unknown' }
  const selected = chosen as Charge[]
  if (selected.some((c) => chargeStatus(c, payments, now) === 'paid')) return { ok: false, error: 'alreadyPaid' }
  const token = idGen()
  return {
    ok: true,
    payment: {
      id: `pay-${token}`,
      chargeIds: ids,
      amount: sum(selected),
      paidAt: now.toISOString(),
      method,
      reference: `${PREFIX[method]}-${token}`,
      receiptNumber: `REC-${now.getFullYear()}-${token}`,
    },
  }
}
