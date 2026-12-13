import { describe, expect, it } from 'vitest'
import { canCancel, daySlots, slotAvailability, upcomingBookings, validateBooking } from '@/lib/residents/bookings'
import { addDays, minutesToTime, timeToMinutes, toDateKey } from '@/lib/residents/dates'
import type { Amenity, Booking } from '@/lib/residents/schema'

// Miércoles 2026-03-11 12:00 hora local.
const now = new Date(2026, 2, 11, 12, 0)
const today = toDateKey(now)
const ME = 'res-me'
const OTHER = 'res-other'

const amenity: Amenity = {
  id: 'pool',
  name: { en: 'Pool', es: 'Alberca' },
  description: { en: 'd', es: 'd' },
  capacity: 2,
  openMinute: 8 * 60,
  closeMinute: 20 * 60,
  slotMinutes: 60,
  maxSlotsPerBooking: 2,
  maxAdvanceDays: 7,
  minNoticeHours: 2,
  cancelNoticeHours: 4,
  maxActivePerResident: 2,
  depositMxn: 0,
  rules: [],
}

const booking = (over: Partial<Booking>): Booking => ({
  id: 'b1',
  amenityId: 'pool',
  residentId: OTHER,
  date: addDays(today, 1),
  startMinute: 10 * 60,
  slots: 1,
  createdAt: now.toISOString(),
  ...over,
})
const req = (over: Partial<{ date: string; startMinute: number; slots: number }> = {}) => ({
  date: addDays(today, 1),
  startMinute: 10 * 60,
  slots: 1,
  ...over,
})

describe('fechas', () => {
  it('addDays cruza meses y toDateKey rellena con ceros', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
    expect(toDateKey(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
  it('convierte minutos y HH:MM', () => {
    expect(minutesToTime(605)).toBe('10:05')
    expect(timeToMinutes('10:05')).toBe(605)
  })
})

describe('daySlots', () => {
  it('genera franjas dentro del horario', () => {
    const slots = daySlots(amenity)
    expect(slots).toHaveLength(12)
    expect(slots[0]).toEqual({ startMinute: 480, endMinute: 540 })
    expect(slots.at(-1)?.endMinute).toBe(1200)
  })
  it('descarta la franja que no cabe antes del cierre', () => {
    expect(daySlots({ ...amenity, openMinute: 480, closeMinute: 1260, slotMinutes: 180 })).toHaveLength(4)
  })
})

describe('slotAvailability', () => {
  const at = (bookings: Booking[], date = addDays(today, 1)) =>
    slotAvailability(amenity, date, bookings, ME, now).find((s) => s.startMinute === 600)

  it('marca libre, con capacidad compartida y llena', () => {
    expect(at([])).toMatchObject({ state: 'free', remaining: 2 })
    expect(at([booking({})])).toMatchObject({ state: 'free', remaining: 1 })
    expect(at([booking({}), booking({ id: 'b2' })])).toMatchObject({ state: 'full', remaining: 0 })
  })
  it('una reserva de varias franjas ocupa todas las que cubre', () => {
    const wide = booking({ startMinute: 9 * 60, slots: 2 })
    expect(at([wide])?.remaining).toBe(1)
  })
  it('marca las del residente como mine y las pasadas como past', () => {
    expect(at([booking({ residentId: ME })])?.state).toBe('mine')
    const slots = slotAvailability(amenity, today, [], ME, now)
    expect(slots.find((s) => s.startMinute === 11 * 60)?.state).toBe('past')
    expect(slots.find((s) => s.startMinute === 12 * 60)?.state).toBe('past')
    expect(slots.find((s) => s.startMinute === 13 * 60)?.state).toBe('free')
  })
  it('ignora otras amenidades y otros días', () => {
    expect(at([booking({ amenityId: 'spa' })])?.remaining).toBe(2)
    expect(at([booking({ date: addDays(today, 2) })])?.remaining).toBe(2)
  })
})

describe('validateBooking', () => {
  const check = (r = req(), bookings: Booking[] = []) => validateBooking(r, amenity, bookings, ME, now)

  it('acepta una reserva válida', () => {
    expect(check()).toEqual({ ok: true })
  })
  it('outsideHours: antes de abrir, desalineada o pasando del cierre', () => {
    expect(check(req({ startMinute: 7 * 60 }))).toEqual({ ok: false, reason: 'outsideHours' })
    expect(check(req({ startMinute: 10 * 60 + 30 }))).toEqual({ ok: false, reason: 'outsideHours' })
    expect(check(req({ startMinute: 19 * 60, slots: 2 }))).toEqual({ ok: false, reason: 'outsideHours' })
  })
  it('tooLong', () => {
    expect(check(req({ slots: 3 }))).toEqual({ ok: false, reason: 'tooLong' })
  })
  it('tooSoon: pasado o dentro del aviso mínimo', () => {
    expect(check(req({ date: today, startMinute: 11 * 60 }))).toEqual({ ok: false, reason: 'tooSoon' })
    expect(check(req({ date: today, startMinute: 13 * 60 }))).toEqual({ ok: false, reason: 'tooSoon' })
    expect(check(req({ date: today, startMinute: 14 * 60 }))).toEqual({ ok: true })
  })
  it('tooFar', () => {
    expect(check(req({ date: addDays(today, 8) }))).toEqual({ ok: false, reason: 'tooFar' })
    expect(check(req({ date: addDays(today, 7) }))).toEqual({ ok: true })
  })
  it('full cuando una franja cubierta no tiene lugar', () => {
    const full = [booking({}), booking({ id: 'b2' })]
    expect(check(req(), full)).toEqual({ ok: false, reason: 'full' })
    expect(check(req({ startMinute: 9 * 60, slots: 2 }), full)).toEqual({ ok: false, reason: 'full' })
  })
  it('overlap con una reserva propia en franjas solapadas', () => {
    const mine = booking({ residentId: ME, startMinute: 10 * 60, slots: 2 })
    expect(check(req({ startMinute: 11 * 60 }), [mine])).toEqual({ ok: false, reason: 'overlap' })
    expect(check(req({ startMinute: 12 * 60 }), [mine])).toEqual({ ok: true })
  })
  it('limit con reservas futuras activas, sin contar otras amenidades ni pasadas', () => {
    const mine = (id: string, day: number) => booking({ id, residentId: ME, date: addDays(today, day), startMinute: 15 * 60 })
    const two = [mine('a', 2), mine('b', 3)]
    expect(check(req(), two)).toEqual({ ok: false, reason: 'limit' })
    expect(check(req(), [mine('a', 2), booking({ id: 'x', residentId: ME, amenityId: 'spa', date: addDays(today, 3) })])).toEqual({ ok: true })
    expect(check(req(), [mine('a', 2), booking({ id: 'p', residentId: ME, date: today, startMinute: 9 * 60 })])).toEqual({ ok: true })
  })
})

describe('canCancel', () => {
  it('permite cancelar con al menos cancelNoticeHours de anticipación', () => {
    expect(canCancel(booking({ date: today, startMinute: 16 * 60 }), amenity, now)).toBe(true)
    expect(canCancel(booking({ date: today, startMinute: 15 * 60 }), amenity, now)).toBe(false)
  })
})

describe('upcomingBookings', () => {
  it('filtra al residente, descarta pasadas y ordena por inicio', () => {
    const late = booking({ id: 'late', residentId: ME, date: addDays(today, 3) })
    const soon = booking({ id: 'soon', residentId: ME, date: addDays(today, 1), startMinute: 9 * 60 })
    const past = booking({ id: 'past', residentId: ME, date: today, startMinute: 9 * 60 })
    const other = booking({ id: 'other' })
    expect(upcomingBookings([late, other, past, soon], ME, now).map((b) => b.id)).toEqual(['soon', 'late'])
  })
})
