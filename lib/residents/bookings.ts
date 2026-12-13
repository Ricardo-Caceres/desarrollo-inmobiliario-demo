import { addDays, dateTimeAt, toDateKey } from './dates'
import type { Amenity, Booking } from './schema'

export type SlotState = 'free' | 'full' | 'past' | 'mine'
export type Slot = { startMinute: number; endMinute: number }
export type SlotAvailability = Slot & { remaining: number; state: SlotState }
export type BookingRequest = Pick<Booking, 'date' | 'startMinute' | 'slots'>
export type BookingError = 'outsideHours' | 'tooLong' | 'tooSoon' | 'tooFar' | 'full' | 'overlap' | 'limit'
export type Validation = { ok: true } | { ok: false; reason: BookingError }

const HOUR_MS = 3_600_000

/** Franjas del día, de apertura a cierre, sin salirse del horario. */
export function daySlots(amenity: Amenity): Slot[] {
  const slots: Slot[] = []
  for (let start = amenity.openMinute; start + amenity.slotMinutes <= amenity.closeMinute; start += amenity.slotMinutes) {
    slots.push({ startMinute: start, endMinute: start + amenity.slotMinutes })
  }
  return slots
}

export function bookingEndMinute(booking: Pick<Booking, 'startMinute' | 'slots'>, amenity: Amenity): number {
  return booking.startMinute + booking.slots * amenity.slotMinutes
}

export function bookingStart(booking: Pick<Booking, 'date' | 'startMinute'>): Date {
  return dateTimeAt(booking.date, booking.startMinute)
}

const overlaps = (aStart: number, aEnd: number, bStart: number, bEnd: number) => aStart < bEnd && bStart < aEnd

function bookingsOn(amenity: Amenity, date: string, bookings: Booking[]): Booking[] {
  return bookings.filter((b) => b.amenityId === amenity.id && b.date === date)
}

function occupancy(slot: Slot, amenity: Amenity, sameDay: Booking[]): Booking[] {
  return sameDay.filter((b) => overlaps(slot.startMinute, slot.endMinute, b.startMinute, bookingEndMinute(b, amenity)))
}

export function slotAvailability(
  amenity: Amenity,
  date: string,
  bookings: Booking[],
  residentId: string,
  now: Date,
): SlotAvailability[] {
  const sameDay = bookingsOn(amenity, date, bookings)
  return daySlots(amenity).map((slot) => {
    const taken = occupancy(slot, amenity, sameDay)
    const remaining = Math.max(0, amenity.capacity - taken.length)
    const state: SlotState = taken.some((b) => b.residentId === residentId)
      ? 'mine'
      : dateTimeAt(date, slot.startMinute) <= now
        ? 'past'
        : remaining === 0
          ? 'full'
          : 'free'
    return { ...slot, remaining, state }
  })
}

export function upcomingBookings(bookings: Booking[], residentId: string, now: Date): Booking[] {
  return bookings
    .filter((b) => b.residentId === residentId && bookingStart(b) > now)
    .sort((a, b) => bookingStart(a).getTime() - bookingStart(b).getTime())
}

export function validateBooking(
  req: BookingRequest,
  amenity: Amenity,
  bookings: Booking[],
  residentId: string,
  now: Date,
): Validation {
  const fail = (reason: BookingError): Validation => ({ ok: false, reason })
  const end = bookingEndMinute(req, amenity)
  const aligned = (req.startMinute - amenity.openMinute) % amenity.slotMinutes === 0
  if (req.slots < 1 || !aligned || req.startMinute < amenity.openMinute || end > amenity.closeMinute) {
    return fail('outsideHours')
  }
  if (req.slots > amenity.maxSlotsPerBooking) return fail('tooLong')
  if (dateTimeAt(req.date, req.startMinute).getTime() - now.getTime() < amenity.minNoticeHours * HOUR_MS) {
    return fail('tooSoon')
  }
  if (req.date > addDays(toDateKey(now), amenity.maxAdvanceDays)) return fail('tooFar')

  const sameDay = bookingsOn(amenity, req.date, bookings)
  const clash = sameDay.filter((b) => overlaps(req.startMinute, end, b.startMinute, bookingEndMinute(b, amenity)))
  if (clash.some((b) => b.residentId === residentId)) return fail('overlap')
  // Capacidad: cada franja solicitada debe tener lugar.
  const full = daySlots(amenity)
    .filter((s) => overlaps(req.startMinute, end, s.startMinute, s.endMinute))
    .some((s) => occupancy(s, amenity, sameDay).length >= amenity.capacity)
  if (full) return fail('full')
  const active = upcomingBookings(bookings, residentId, now).filter((b) => b.amenityId === amenity.id)
  if (active.length >= amenity.maxActivePerResident) return fail('limit')
  return { ok: true }
}

export function canCancel(booking: Booking, amenity: Amenity, now: Date): boolean {
  return bookingStart(booking).getTime() - now.getTime() >= amenity.cancelNoticeHours * HOUR_MS
}
