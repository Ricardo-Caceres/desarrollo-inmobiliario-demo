import { z } from 'zod'
import {
  type Localized,
  TICKET_CATEGORIES,
  TICKET_LOCATIONS,
  TICKET_PRIORITIES,
  type Ticket,
  type TicketStatus,
} from './schema'
import { type FieldErrorCode, fieldErrors } from './validation'

/** Para la demo: el reporte pasa a "en proceso" a los 2 min y a "resuelto" a los 10 min de abrirse. */
export const IN_PROGRESS_AFTER_MS = 2 * 60_000
export const RESOLVED_AFTER_MS = 10 * 60_000

const TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  open: ['inProgress'],
  inProgress: ['resolved'],
  // El residente confirma (cierra) o reabre un reporte resuelto; cerrado es definitivo.
  resolved: ['closed', 'open'],
  closed: [],
}

export const NOTE_IN_PROGRESS: Localized = {
  en: 'Assigned to the maintenance team.',
  es: 'Asignado al equipo de mantenimiento.',
}
export const NOTE_RESOLVED: Localized = {
  en: 'Work completed. Please confirm and rate the service.',
  es: 'Trabajo concluido. Confirma y califica el servicio.',
}
export const NOTE_REOPENED: Localized = { en: 'Reopened by the resident.', es: 'Reabierto por el residente.' }

export function canTransition(from: TicketStatus, to: TicketStatus): boolean {
  return TRANSITIONS[from].includes(to)
}

const ticketInputSchema = z.object({
  category: z.enum(TICKET_CATEGORIES),
  location: z.enum(TICKET_LOCATIONS),
  title: z.string().trim().min(3).max(80),
  description: z.string().trim().min(10).max(600),
  priority: z.enum(TICKET_PRIORITIES),
})
export type TicketInput = z.infer<typeof ticketInputSchema>
export type TicketField = keyof TicketInput
export type TicketErrors = Partial<Record<TicketField, FieldErrorCode>>
export type TicketResult = { ok: true; data: TicketInput } | { ok: false; errors: TicketErrors }

/** Valida el formulario de reporte; devuelve el primer error por campo. */
export function validateTicket(input: Record<string, unknown>): TicketResult {
  const parsed = ticketInputSchema.safeParse(input)
  if (parsed.success) return { ok: true, data: parsed.data }
  return { ok: false, errors: fieldErrors<TicketField>(parsed.error, input) }
}

/** Reporte nuevo; `idGen` aporta el token único del id y el folio. */
export function buildTicket(input: TicketInput, now: Date, idGen: () => string): Ticket {
  const token = idGen()
  const at = now.toISOString()
  return {
    id: `tk-${token}`,
    folio: `MNT-${token}`,
    ...input,
    status: 'open',
    createdAt: at,
    history: [{ status: 'open', at }],
    simulated: true,
  }
}

/** Mueve el reporte a otro estado; null si la transición no está permitida. */
export function advanceTicket(ticket: Ticket, to: TicketStatus, at: Date, note?: Localized): Ticket | null {
  if (!canTransition(ticket.status, to)) return null
  return { ...ticket, status: to, history: [...ticket.history, { status: to, at: at.toISOString(), ...(note ? { note } : {}) }] }
}

/** Instante en que el reporte quedó abierto por última vez (creación o reapertura). */
function openedAt(ticket: Ticket): number {
  const last = [...ticket.history].reverse().find((h) => h.status === 'open')
  return new Date(last?.at ?? ticket.createdAt).getTime()
}

/**
 * Avanza un reporte simulado según el tiempo desde que se abrió; devuelve el mismo objeto si no cambia.
 * Los registros llevan la hora en que "habría" ocurrido el cambio, no la de la consulta.
 */
export function simulateProgress(ticket: Ticket, now: Date): Ticket {
  if (!ticket.simulated) return ticket
  const start = openedAt(ticket)
  const elapsed = now.getTime() - start
  let next = ticket
  if (next.status === 'open' && elapsed >= IN_PROGRESS_AFTER_MS) {
    next = advanceTicket(next, 'inProgress', new Date(start + IN_PROGRESS_AFTER_MS), NOTE_IN_PROGRESS) ?? next
  }
  if (next.status === 'inProgress' && elapsed >= RESOLVED_AFTER_MS) {
    next = advanceTicket(next, 'resolved', new Date(start + RESOLVED_AFTER_MS), NOTE_RESOLVED) ?? next
  }
  return next
}

/** Califica (1 a 5) y cierra un reporte resuelto; null si no se puede. */
export function rateAndClose(ticket: Ticket, rating: number, now: Date): Ticket | null {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return null
  const closed = advanceTicket(ticket, 'closed', now)
  return closed && { ...closed, rating }
}

/** Reabre un reporte resuelto: vuelve a avanzar solo y pierde la calificación. */
export function reopenTicket(ticket: Ticket, now: Date): Ticket | null {
  const reopened = advanceTicket(ticket, 'open', now, NOTE_REOPENED)
  if (!reopened) return null
  const next: Ticket = { ...reopened, simulated: true }
  delete next.rating
  return next
}

/** Los guardados reemplazan a los de ejemplo con el mismo id; más recientes primero. */
export function allTickets(seed: Ticket[], own: Ticket[]): Ticket[] {
  const ownIds = new Set(own.map((t) => t.id))
  return [...seed.filter((t) => !ownIds.has(t.id)), ...own].sort(
    (a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id),
  )
}

export const isOpenTicket = (ticket: Pick<Ticket, 'status'>): boolean => ticket.status === 'open' || ticket.status === 'inProgress'

export const openTicketCount = (tickets: Ticket[]): number => tickets.filter(isOpenTicket).length
