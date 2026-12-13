import { describe, expect, it } from 'vitest'
import { AMENITIES, DEMO_RESIDENT, getAmenity, seedState } from '@/lib/residents/data'
import { toDateKey } from '@/lib/residents/dates'
import { daySlots, upcomingBookings } from '@/lib/residents/bookings'
import type { Booking } from '@/lib/residents/schema'
import { emptyState, parsePortalState, portalReducer } from '@/lib/residents/state'
import { browserStorage, memoryStorage } from '@/lib/residents/storage'

const now = new Date(2026, 5, 15, 9, 30)
const booking: Booking = {
  id: 'b1',
  amenityId: 'spa',
  residentId: DEMO_RESIDENT.id,
  date: '2026-06-20',
  startMinute: 600,
  slots: 1,
  createdAt: now.toISOString(),
}

describe('portalReducer', () => {
  it('book agrega y cancel quita sin mutar', () => {
    const booked = portalReducer(emptyState, { type: 'book', booking })
    expect(booked.bookings).toEqual([booking])
    expect(emptyState.bookings).toHaveLength(0)
    expect(portalReducer(booked, { type: 'cancel', bookingId: 'b1' }).bookings).toEqual([])
    expect(portalReducer(booked, { type: 'cancel', bookingId: 'nope' })).toEqual(booked)
  })
  it('reset reemplaza todo el estado', () => {
    const next = seedState(now)
    expect(portalReducer(emptyState, { type: 'reset', state: next })).toBe(next)
  })
})

describe('parsePortalState', () => {
  it('acepta un estado válido, también tras pasar por JSON', () => {
    const state = seedState(now)
    expect(parsePortalState(JSON.parse(JSON.stringify(state)))).toEqual(JSON.parse(JSON.stringify(state)))
  })
  it('rechaza datos inválidos', () => {
    expect(parsePortalState(null)).toBeNull()
    expect(parsePortalState({ version: 2, bookings: [] })).toBeNull()
    expect(parsePortalState({ version: 1, bookings: [{ id: 'x' }] })).toBeNull()
    expect(parsePortalState('texto')).toBeNull()
  })
})

describe('seedState', () => {
  it('genera fechas relativas a now, todas futuras', () => {
    const seed = seedState(now)
    const today = toDateKey(now)
    expect(seed.bookings.every((b) => b.date > today)).toBe(true)
    expect(seedState(new Date(2027, 0, 1)).bookings[0].date).toBe('2027-01-03')
  })
  it('incluye una reserva futura del residente demo y es válida', () => {
    const seed = seedState(now)
    expect(upcomingBookings(seed.bookings, DEMO_RESIDENT.id, now)).toHaveLength(1)
    expect(parsePortalState(seed)).not.toBeNull()
  })
  it('las reservas caen en franjas reales de su amenidad', () => {
    for (const b of seedState(now).bookings) {
      const amenity = getAmenity(b.amenityId)
      expect(amenity, b.id).toBeDefined()
      expect(daySlots(amenity!).some((s) => s.startMinute === b.startMinute), b.id).toBe(true)
    }
  })
  it('define las 5 amenidades de Obsidia', () => {
    expect(AMENITIES.map((a) => a.id)).toEqual(['pool', 'spa', 'club', 'cinema', 'sky-garden'])
  })
})

describe('almacenamiento', () => {
  it('memoryStorage guarda y devuelve lo último', () => {
    const storage = memoryStorage()
    expect(storage.load()).toBeNull()
    storage.save(emptyState)
    expect(storage.load()).toEqual(emptyState)
    expect(memoryStorage({ a: 1 }).load()).toEqual({ a: 1 })
  })
  it('browserStorage no falla sin localStorage (SSR)', () => {
    const storage = browserStorage()
    expect(storage.load()).toBeNull()
    expect(() => storage.save(emptyState)).not.toThrow()
  })
})
