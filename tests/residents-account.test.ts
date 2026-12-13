import { describe, expect, it } from 'vitest'
import {
  accountSummary,
  chargeStatus,
  lateFee,
  lateFeeCharges,
  LATE_FEE_RATE,
  overdueMonths,
  payCharges,
  statement,
} from '@/lib/residents/account'
import { MAINTENANCE_CENTS, RESERVE_FUND_CENTS, seedCharges, seedPayments } from '@/lib/residents/account-data'
import { addMonths, endOfMonth, shiftPeriod } from '@/lib/residents/dates'
import type { Charge, Payment } from '@/lib/residents/schema'
import { emptyState, parsePortalState, portalReducer } from '@/lib/residents/state'

const now = new Date(2026, 5, 15, 9, 30)
const charge = (over: Partial<Charge> = {}): Charge => ({
  id: 'c1',
  period: '2026-05',
  concept: 'maintenance',
  amount: 100_000,
  dueDate: '2026-05-31',
  ...over,
})
const ids = () => 'TOK1'
const MONTHLY = MAINTENANCE_CENTS + RESERVE_FUND_CENTS

describe('fechas de periodo', () => {
  it('suma meses con el día recortado y calcula fin de mes', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29')
    expect(addMonths('2026-11-15', 3)).toBe('2027-02-15')
    expect(endOfMonth('2026-02')).toBe('2026-02-28')
    expect(shiftPeriod('2026-01', -1)).toBe('2025-12')
  })
})

describe('chargeStatus', () => {
  it('pendiente hasta el día del vencimiento, vencido al día siguiente', () => {
    const c = charge({ dueDate: '2026-06-15' })
    expect(chargeStatus(c, [], now)).toBe('pending')
    expect(chargeStatus(c, [], new Date(2026, 5, 16))).toBe('overdue')
  })
  it('pagado si algún pago lo incluye, aunque esté vencido', () => {
    const payment = { chargeIds: ['c1'] } as Payment
    expect(chargeStatus(charge(), [payment], now)).toBe('paid')
  })
})

describe('recargo por mora', () => {
  it('cuenta mes o fracción desde el vencimiento', () => {
    const due = '2026-05-31'
    expect(overdueMonths(due, new Date(2026, 4, 31))).toBe(0)
    expect(overdueMonths(due, new Date(2026, 5, 1))).toBe(1)
    expect(overdueMonths(due, new Date(2026, 5, 30))).toBe(1)
    expect(overdueMonths(due, new Date(2026, 6, 1))).toBe(2)
    expect(overdueMonths('2026-01-31', new Date(2026, 2, 1))).toBe(2)
  })
  it('aplica el 2 % por mes sobre el monto, redondeado a centavos', () => {
    expect(LATE_FEE_RATE).toBe(0.02)
    expect(lateFee(charge(), new Date(2026, 5, 1))).toBe(2_000)
    expect(lateFee(charge(), new Date(2026, 6, 1))).toBe(4_000)
    expect(lateFee(charge({ amount: 12_345 }), new Date(2026, 5, 1))).toBe(247)
    expect(lateFee(charge(), new Date(2026, 4, 31))).toBe(0)
    expect(lateFee(charge({ concept: 'lateFee' }), new Date(2026, 6, 1))).toBe(0)
  })
  it('deriva cargos lateFee solo de lo vencido sin pagar', () => {
    const overdue = charge()
    const paid = charge({ id: 'c2' })
    const derived = lateFeeCharges([overdue, paid], [{ chargeIds: ['c2'] } as Payment], now)
    expect(derived).toHaveLength(1)
    expect(derived[0]).toMatchObject({ id: 'late-c1', concept: 'lateFee', amount: 2_000 })
  })
})

describe('datos de ejemplo', () => {
  const charges = seedCharges(now)
  const payments = seedPayments(now)
  it('tiene 7 meses de cuotas y una extraordinaria a 3 meses', () => {
    expect(charges).toHaveLength(7 * 2 + 1)
    expect(charges.find((c) => c.concept === 'extraordinary')?.dueDate).toBe('2026-09-30')
    expect(new Set(charges.map((c) => c.id)).size).toBe(charges.length)
  })
  it('mes anterior vencido, actual pendiente, resto pagado', () => {
    const status = (period: string) =>
      charges.filter((c) => c.period === period && c.concept !== 'extraordinary').map((c) => chargeStatus(c, payments, now))
    expect(status('2026-05')).toEqual(['overdue', 'overdue'])
    expect(status('2026-06')).toEqual(['pending', 'pending'])
    expect(status('2025-12')).toEqual(['paid', 'paid'])
    expect(status('2026-04')).toEqual(['paid', 'paid'])
  })
})

describe('accountSummary', () => {
  const charges = seedCharges(now)
  const payments = seedPayments(now)
  it('suma saldo, vencido, recargos, próximo vencimiento y pagado en el año', () => {
    const s = accountSummary(charges, payments, now)
    expect(s.overdue).toBe(MONTHLY)
    expect(s.balance).toBe(MONTHLY * 2 + 1_200_000)
    expect(s.lateFees).toBe(Math.round(MAINTENANCE_CENTS * 0.02) + Math.round(RESERVE_FUND_CENTS * 0.02))
    expect(s.nextDue).toEqual({ date: '2026-06-30', amount: MONTHLY })
    // Pagos de ejemplo de 2026: enero a abril.
    expect(s.paidThisYear).toBe(MONTHLY * 4)
  })
  it('sin deudas no hay saldo ni próximo vencimiento', () => {
    const s = accountSummary([charge()], [{ chargeIds: ['c1'], amount: 100_000, paidAt: now.toISOString() } as Payment], now)
    expect(s).toMatchObject({ balance: 0, overdue: 0, lateFees: 0, nextDue: null, paidThisYear: 100_000 })
  })
})

describe('statement', () => {
  it('ordena por fecha, cargo antes que pago, con saldo corriente', () => {
    const charges = [charge({ id: 'a', period: '2026-04', amount: 500 }), charge({ id: 'b', period: '2026-05', amount: 700 })]
    const payment = { id: 'p1', chargeIds: ['a'], amount: 500, paidAt: new Date(2026, 3, 1, 10).toISOString() } as Payment
    const rows = statement(charges, [payment])
    expect(rows.map((r) => [r.id, r.amount, r.balance])).toEqual([
      ['a', 500, 500],
      ['p1', -500, 0],
      ['b', 700, 700],
    ])
  })
  it('con los datos de ejemplo el saldo final es el saldo por pagar', () => {
    const rows = statement(seedCharges(now), seedPayments(now))
    expect(rows.at(-1)?.balance).toBe(accountSummary(seedCharges(now), seedPayments(now), now).balance)
  })
})

describe('payCharges', () => {
  const charges = [charge(), charge({ id: 'c2', concept: 'reserveFund', amount: 20_000 })]
  it('crea el pago con folio y recibo deterministas', () => {
    const result = payCharges(charges, [], ['c1', 'c2'], 'spei', now, ids)
    expect(result).toEqual({
      ok: true,
      payment: {
        id: 'pay-TOK1',
        chargeIds: ['c1', 'c2'],
        amount: 120_000,
        paidAt: now.toISOString(),
        method: 'spei',
        reference: 'SPEI-TOK1',
        receiptNumber: 'REC-2026-TOK1',
      },
    })
  })
  it('rechaza lista vacía, cargos inexistentes, recargos y ya pagados', () => {
    expect(payCharges(charges, [], [], 'card', now, ids)).toEqual({ ok: false, error: 'empty' })
    expect(payCharges(charges, [], ['nope'], 'card', now, ids)).toEqual({ ok: false, error: 'unknown' })
    expect(payCharges(charges, [], ['late-c1'], 'card', now, ids)).toEqual({ ok: false, error: 'unknown' })
    const paid = { chargeIds: ['c1'] } as Payment
    expect(payCharges(charges, [paid], ['c1', 'c2'], 'card', now, ids)).toEqual({ ok: false, error: 'alreadyPaid' })
  })
  it('ignora ids repetidos', () => {
    const result = payCharges(charges, [], ['c1', 'c1'], 'oxxo', now, ids)
    expect(result.ok && result.payment.amount).toBe(100_000)
  })
})

describe('estado guardado', () => {
  it('un estado de la Fase 12 sin payments sigue siendo válido', () => {
    const old = { version: 1, bookings: [], readNoticeIds: ['x'], notices: [] }
    expect(parsePortalState(old)?.payments).toEqual([])
  })
  it('pay agrega el pago sin mutar', () => {
    const result = payCharges([charge()], [], ['c1'], 'card', now, ids)
    if (!result.ok) throw new Error('esperaba ok')
    const next = portalReducer(emptyState, { type: 'pay', payment: result.payment })
    expect(next.payments).toEqual([result.payment])
    expect(emptyState.payments).toHaveLength(0)
    expect(parsePortalState(JSON.parse(JSON.stringify(next)))?.payments).toEqual([result.payment])
  })
})
