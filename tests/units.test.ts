import { describe, expect, it } from 'vitest'
import { localContent } from '@/lib/content/local'
import type { PaymentPlan, Unit } from '@/lib/content/schema'
import { filterUnits, findUnit, unitsByFloor } from '@/lib/units/filter'
import { paymentSchedule } from '@/lib/units/payments'

const plan = (over: Partial<PaymentPlan>): PaymentPlan => ({
  id: 'p',
  name: { en: 'p', es: 'p' },
  downPaymentPct: 30,
  installmentsPct: 40,
  onDeliveryPct: 30,
  installmentsMonths: 18,
  discountPct: 0,
  ...over,
})

const unit = (id: string, floor: number, typeId: string, status: Unit['status'], price = 100): Unit => ({
  id,
  typeId,
  floor,
  view: 'city',
  price,
  status,
})

describe('paymentSchedule', () => {
  it('reparte 30/40/30 en 18 meses sin descuento', () => {
    const s = paymentSchedule(300_000, plan({}))
    expect(s).toEqual({
      listPrice: 300_000,
      discount: 0,
      finalPrice: 300_000,
      downPayment: 90_000,
      installmentsTotal: 120_000,
      months: 18,
      monthly: 6_667,
      onDelivery: 90_000,
    })
  })

  it('aplica el descuento antes de repartir; contado no tiene mensualidades', () => {
    const s = paymentSchedule(210_000, plan({ downPaymentPct: 100, installmentsPct: 0, onDeliveryPct: 0, installmentsMonths: 0, discountPct: 8 }))
    expect(s.discount).toBe(16_800)
    expect(s.finalPrice).toBe(193_200)
    expect(s.downPayment).toBe(193_200)
    expect(s.installmentsTotal).toBe(0)
    expect(s.monthly).toBe(0)
    expect(s.onDelivery).toBe(0)
  })

  it('las partes siempre suman el precio final, aunque haya redondeo', () => {
    for (const price of [210_001, 14_210_000, 333_333, 999_999]) {
      for (const p of [plan({}), plan({ downPaymentPct: 35, installmentsPct: 35, onDeliveryPct: 30, discountPct: 3 })]) {
        const s = paymentSchedule(price, p)
        expect(s.downPayment + s.installmentsTotal + s.onDelivery).toBe(s.finalPrice)
        expect(Number.isInteger(s.finalPrice)).toBe(true)
      }
    }
  })
})

describe('filtros de unidades', () => {
  const units = [unit('A-101', 0, 'studio', 'available'), unit('A-102', 0, 'loft', 'sold'), unit('A-201', 1, 'studio', 'reserved')]

  it('filtra por prototipo y por disponibilidad', () => {
    expect(filterUnits(units, {}).map((u) => u.id)).toEqual(['A-101', 'A-102', 'A-201'])
    expect(filterUnits(units, { typeId: 'studio' }).map((u) => u.id)).toEqual(['A-101', 'A-201'])
    expect(filterUnits(units, { onlyAvailable: true }).map((u) => u.id)).toEqual(['A-101'])
    expect(filterUnits(units, { typeId: 'loft', onlyAvailable: true })).toEqual([])
  })

  it('agrupa por nivel de arriba hacia abajo, conservando el orden de columna', () => {
    expect(unitsByFloor(units).map(({ floor, units: row }) => [floor, row.map((u) => u.id)])).toEqual([
      [1, ['A-201']],
      [0, ['A-101', 'A-102']],
    ])
  })

  it('findUnit busca por id dentro de un desarrollo', () => {
    const dev = localContent.developments[0]
    expect(findUnit(dev, dev.units[3].id)).toBe(dev.units[3])
    expect(findUnit(dev, 'Z-999')).toBeUndefined()
  })
})
