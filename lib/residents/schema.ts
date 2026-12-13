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

export const CHARGE_CONCEPTS = ['maintenance', 'reserveFund', 'extraordinary', 'amenityDeposit', 'lateFee'] as const
export type ChargeConcept = (typeof CHARGE_CONCEPTS)[number]
export const PAYMENT_METHODS = ['card', 'spei', 'oxxo'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

/** Importes en centavos de MXN (enteros) para evitar redondeos. */
export const chargeSchema = z.object({
  id,
  /** Periodo de devengo 'YYYY-MM'. */
  period: z.string().regex(/^\d{4}-\d{2}$/),
  concept: z.enum(CHARGE_CONCEPTS),
  description: localizedSchema.optional(),
  amount: z.number().int().min(1),
  /** Fecha límite 'YYYY-MM-DD'. */
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
})
export type Charge = z.infer<typeof chargeSchema>

export const paymentSchema = z.object({
  id,
  chargeIds: z.array(id).min(1),
  /** Centavos de MXN. */
  amount: z.number().int().min(1),
  /** ISO 8601. */
  paidAt: z.string().min(1),
  method: z.enum(PAYMENT_METHODS),
  /** Folio de la operación (ficticio). */
  reference: id,
  receiptNumber: id,
})
export type Payment = z.infer<typeof paymentSchema>

export const TICKET_CATEGORIES = ['plumbing', 'electrical', 'elevator', 'commonArea', 'security', 'cleaning', 'other'] as const
export type TicketCategory = (typeof TICKET_CATEGORIES)[number]
export const TICKET_LOCATIONS = ['unit', 'commonArea'] as const
export const TICKET_PRIORITIES = ['low', 'normal', 'high'] as const
export const TICKET_STATUSES = ['open', 'inProgress', 'resolved', 'closed'] as const
export type TicketStatus = (typeof TICKET_STATUSES)[number]

export const ticketSchema = z.object({
  id,
  /** Folio visible, p. ej. 'MNT-0001'. */
  folio: id,
  category: z.enum(TICKET_CATEGORIES),
  location: z.enum(TICKET_LOCATIONS),
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  priority: z.enum(TICKET_PRIORITIES),
  status: z.enum(TICKET_STATUSES),
  /** ISO 8601. */
  createdAt: z.string().min(1),
  /** Un registro por cambio de estado; la nota es de la administración. */
  history: z.array(z.object({ status: z.enum(TICKET_STATUSES), at: z.string().min(1), note: localizedSchema.optional() })),
  rating: z.number().int().min(1).max(5).optional(),
  /** Solo los reportes con este indicador avanzan solos con el tiempo (la demo se ve viva). */
  simulated: z.boolean().optional(),
})
export type Ticket = z.infer<typeof ticketSchema>

export const VISITOR_KINDS = ['guest', 'delivery', 'service', 'rideshare'] as const
export type VisitorKind = (typeof VISITOR_KINDS)[number]

// El estado (programada, activa, vencida) se deriva de la hora; solo se guarda si se revocó.
export const visitorPassSchema = z.object({
  id,
  name: z.string().trim().min(1),
  kind: z.enum(VISITOR_KINDS),
  /** Fecha local 'YYYY-MM-DD'. */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  fromMinute: minute,
  toMinute: minute,
  plate: z.string().trim().min(1).optional(),
  /** Código numérico de 6 dígitos. */
  code: z.string().regex(/^\d{6}$/),
  /** ISO 8601. */
  createdAt: z.string().min(1),
  revokedAt: z.string().min(1).optional(),
})
export type VisitorPass = z.infer<typeof visitorPassSchema>

// `version` permite migrar si una fase futura cambia la forma del estado.
// Los campos de avisos, pagos y servicios llevan default para que un estado guardado por fases previas siga siendo válido.
export const portalStateSchema = z.object({
  version: z.literal(1),
  bookings: z.array(bookingSchema),
  /** Avisos de ejemplo ya leídos (los de ejemplo no se guardan, solo su id). */
  readNoticeIds: z.array(id).default([]),
  /** Solo los avisos publicados por el residente. */
  notices: z.array(noticeSchema).default([]),
  /** Solo los pagos hechos por el residente; los cargos y pagos de ejemplo no se guardan. */
  payments: z.array(paymentSchema).default([]),
  /** Reportes creados por el residente o de ejemplo ya modificados (el resto sale del seed). */
  tickets: z.array(ticketSchema).default([]),
  visitors: z.array(visitorPassSchema).default([]),
  /** Paquetes de ejemplo ya recogidos (los de ejemplo no se guardan, solo su id). */
  pickedUpPackageIds: z.array(id).default([]),
})
export type PortalState = z.infer<typeof portalStateSchema>
