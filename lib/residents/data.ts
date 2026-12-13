import { addDays, toDateKey } from './dates'
import type { Amenity, Booking, PortalState, Resident } from './schema'

export const DEMO_RESIDENT: Resident = {
  id: 'res-t1001',
  name: 'Daniela Ortiz',
  unit: 'T-1001',
  development: 'obsidia-polanco',
}

// Vecinos ficticios que ocupan franjas para que la disponibilidad se vea real.
const NEIGHBORS = ['res-t0402', 'res-t0805', 'res-t1203', 'res-t1504'] as const

const h = (hours: number) => hours * 60

export const AMENITIES: Amenity[] = [
  {
    id: 'pool',
    name: { en: 'Heated pool', es: 'Alberca climatizada' },
    description: {
      en: 'Heated rooftop pool with loungers and a shaded deck.',
      es: 'Alberca climatizada en azotea con camastros y terraza techada.',
    },
    capacity: 6,
    openMinute: h(7),
    closeMinute: h(21),
    slotMinutes: 60,
    maxSlotsPerBooking: 2,
    maxAdvanceDays: 7,
    minNoticeHours: 1,
    cancelNoticeHours: 1,
    maxActivePerResident: 3,
    depositMxn: 0,
    rules: [
      { en: 'Up to 6 residents per hour.', es: 'Hasta 6 residentes por hora.' },
      { en: 'Shower before entering the water.', es: 'Es obligatorio ducharse antes de entrar.' },
      { en: 'Children must be accompanied by an adult.', es: 'Los menores deben ir acompañados por un adulto.' },
    ],
  },
  {
    id: 'spa',
    name: { en: 'Spa', es: 'Spa' },
    description: {
      en: 'Sauna, steam room and two treatment rooms.',
      es: 'Sauna, vapor y dos cabinas de tratamiento.',
    },
    capacity: 2,
    openMinute: h(9),
    closeMinute: h(20),
    slotMinutes: 60,
    maxSlotsPerBooking: 2,
    maxAdvanceDays: 14,
    minNoticeHours: 4,
    cancelNoticeHours: 4,
    maxActivePerResident: 2,
    depositMxn: 0,
    rules: [
      { en: 'Two bookings per hour, one per treatment room.', es: 'Dos reservas por hora, una por cabina.' },
      { en: 'Arrive 10 minutes early.', es: 'Llega 10 minutos antes.' },
      { en: 'Treatments are billed separately.', es: 'Los tratamientos se cobran aparte.' },
    ],
  },
  {
    id: 'club',
    name: { en: 'Residents club', es: 'Club de residentes' },
    description: {
      en: 'Event room with kitchen and terrace, for private gatherings.',
      es: 'Salón de eventos con cocina y terraza, para reuniones privadas.',
    },
    capacity: 1,
    openMinute: h(10),
    closeMinute: h(22),
    slotMinutes: 240,
    maxSlotsPerBooking: 1,
    maxAdvanceDays: 30,
    minNoticeHours: 48,
    cancelNoticeHours: 48,
    maxActivePerResident: 1,
    depositMxn: 2000,
    rules: [
      { en: 'Exclusive use for a 4-hour block.', es: 'Uso exclusivo por bloque de 4 horas.' },
      { en: 'Refundable deposit, returned after inspection.', es: 'Depósito reembolsable tras la revisión del salón.' },
      { en: 'Music must end at 22:00.', es: 'La música debe terminar a las 22:00.' },
    ],
  },
  {
    id: 'cinema',
    name: { en: 'Screening room', es: 'Sala de proyección' },
    description: {
      en: 'Private 12-seat screening room with surround sound.',
      es: 'Sala privada de 12 asientos con sonido envolvente.',
    },
    capacity: 1,
    openMinute: h(12),
    closeMinute: h(22),
    slotMinutes: 120,
    maxSlotsPerBooking: 2,
    maxAdvanceDays: 14,
    minNoticeHours: 12,
    cancelNoticeHours: 12,
    maxActivePerResident: 2,
    depositMxn: 0,
    rules: [
      { en: 'Exclusive use, up to 12 people.', es: 'Uso exclusivo, hasta 12 personas.' },
      { en: 'Bring your own content; no outside food.', es: 'Lleva tu contenido; no se permite comida externa.' },
    ],
  },
  {
    id: 'sky-garden',
    name: { en: 'Sky garden', es: 'Jardín en las alturas' },
    description: {
      en: 'Landscaped terrace with grill area and city views.',
      es: 'Terraza ajardinada con asador y vista a la ciudad.',
    },
    capacity: 1,
    openMinute: h(8),
    closeMinute: h(21),
    slotMinutes: 180,
    maxSlotsPerBooking: 1,
    maxAdvanceDays: 14,
    minNoticeHours: 24,
    cancelNoticeHours: 24,
    maxActivePerResident: 1,
    depositMxn: 1000,
    rules: [
      { en: 'Exclusive use for a 3-hour block.', es: 'Uso exclusivo por bloque de 3 horas.' },
      { en: 'Grills must be turned off and cleaned after use.', es: 'Los asadores se apagan y limpian al terminar.' },
    ],
  },
]

export function getAmenity(id: string): Amenity | undefined {
  return AMENITIES.find((a) => a.id === id)
}

/** Reservas de ejemplo con fechas relativas a `now`, para que la demo nunca se vea caducada. */
export function seedState(now: Date): PortalState {
  const today = toDateKey(now)
  const createdAt = now.toISOString()
  const make = (
    n: number,
    amenityId: string,
    residentId: string,
    dayOffset: number,
    startMinute: number,
    slots = 1,
    guests?: number,
  ): Booking => ({
    id: `seed-${n}`,
    amenityId,
    residentId,
    date: addDays(today, dayOffset),
    startMinute,
    slots,
    guests,
    createdAt,
  })
  return {
    version: 1,
    readNoticeIds: [],
    notices: [],
    payments: [],
    tickets: [],
    visitors: [],
    pickedUpPackageIds: [],
    bookings: [
      // Spa lleno mañana a las 18:00 (capacidad 2).
      make(1, 'spa', NEIGHBORS[0], 2, h(18)),
      make(2, 'spa', NEIGHBORS[1], 2, h(18)),
      // Alberca con lugares restantes (capacidad 6).
      make(3, 'pool', NEIGHBORS[2], 1, h(10)),
      make(4, 'pool', NEIGHBORS[3], 1, h(10), 2),
      make(5, 'pool', NEIGHBORS[0], 1, h(10)),
      // Áreas exclusivas ocupadas.
      make(6, 'club', NEIGHBORS[1], 3, h(14), 1, 12),
      make(7, 'club', NEIGHBORS[2], 10, h(18), 1, 20),
      make(8, 'cinema', NEIGHBORS[3], 2, h(20), 1, 6),
      // Reserva del residente demo.
      make(9, 'sky-garden', DEMO_RESIDENT.id, 5, h(17), 1, 4),
    ],
  }
}
