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

export const NOTICE_CATEGORIES = ['maintenance', 'water', 'security', 'assembly', 'event', 'lostFound', 'general'] as const
export type NoticeCategory = (typeof NOTICE_CATEGORIES)[number]

export const noticeSchema = z.object({
  id,
  /** 'admin' lo publica la administración; 'neighbor', un residente. */
  source: z.enum(['admin', 'neighbor']),
  category: z.enum(NOTICE_CATEGORIES),
  priority: z.enum(['normal', 'urgent']),
  title: localizedSchema,
  body: localizedSchema,
  authorId: id.optional(),
  /** Etiqueta del autor, p. ej. la unidad ('T-704'). */
  authorLabel: z.string().trim().min(1).optional(),
  /** ISO 8601. */
  publishedAt: z.string().min(1),
  /** ISO 8601; vigencia de cortes y eventos. */
  startsAt: z.string().min(1).optional(),
  endsAt: z.string().min(1).optional(),
  pinned: z.boolean().optional(),
})
export type Notice = z.infer<typeof noticeSchema>

// Las fases siguientes (pagos, servicios) añaden campos aquí; `version` permite migrar.
// Los campos de avisos llevan default para que un estado guardado por la Fase 11 siga siendo válido.
export const portalStateSchema = z.object({
  version: z.literal(1),
  bookings: z.array(bookingSchema),
  /** Avisos de ejemplo ya leídos (los de ejemplo no se guardan, solo su id). */
  readNoticeIds: z.array(id).default([]),
  /** Solo los avisos publicados por el residente. */
  notices: z.array(noticeSchema).default([]),
})
export type PortalState = z.infer<typeof portalStateSchema>
