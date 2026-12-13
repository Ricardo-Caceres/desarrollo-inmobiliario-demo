import { z } from 'zod'

// Texto bilingüe: ambos idiomas son obligatorios.
export const localizedSchema = z.object({
  en: z.string().trim().min(1),
  es: z.string().trim().min(1),
})
export type Localized = z.infer<typeof localizedSchema>

const id = z.string().trim().min(1)
const minute = z.number().int().min(0).max(1440)

export const residentSchema = z.object({
  id,
  name: z.string().trim().min(1),
  unit: id,
  development: id,
})
export type Resident = z.infer<typeof residentSchema>

// Reglas de un área común; todas las duraciones van en minutos desde medianoche o en horas/días.
export const amenitySchema = z.object({
  id,
  name: localizedSchema,
  description: localizedSchema,
  /** Reservas simultáneas por franja; 1 = uso exclusivo. */
  capacity: z.number().int().min(1),
  openMinute: minute,
  closeMinute: minute,
  slotMinutes: z.number().int().min(15),
  maxSlotsPerBooking: z.number().int().min(1),
  maxAdvanceDays: z.number().int().min(1),
  minNoticeHours: z.number().min(0),
  cancelNoticeHours: z.number().min(0),
  maxActivePerResident: z.number().int().min(1),
  /** Depósito en MXN; 0 si no hay. */
  depositMxn: z.number().min(0),
  rules: z.array(localizedSchema),
})
export type Amenity = z.infer<typeof amenitySchema>

export const bookingSchema = z.object({
  id,
  amenityId: id,
  residentId: id,
  /** Fecha local 'YYYY-MM-DD'. */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startMinute: minute,
  slots: z.number().int().min(1),
  guests: z.number().int().min(0).optional(),
  /** ISO 8601. */
  createdAt: z.string().min(1),
})
export type Booking = z.infer<typeof bookingSchema>

// Las fases siguientes (avisos, pagos, servicios) añaden campos aquí; `version` permite migrar.
export const portalStateSchema = z.object({
  version: z.literal(1),
  bookings: z.array(bookingSchema),
})
export type PortalState = z.infer<typeof portalStateSchema>
