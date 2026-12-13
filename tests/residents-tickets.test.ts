import { describe, expect, it } from 'vitest'
import { type Ticket, ticketSchema } from '@/lib/residents/schema'
import { emptyState, parsePortalState, portalReducer } from '@/lib/residents/state'
import {
  advanceTicket,
  allTickets,
  buildTicket,
  canTransition,
  IN_PROGRESS_AFTER_MS,
  openTicketCount,
  RESOLVED_AFTER_MS,
  rateAndClose,
  reopenTicket,
  simulateProgress,
  validateTicket,
} from '@/lib/residents/tickets'
import { seedTickets } from '@/lib/residents/tickets-data'

const now = new Date(2026, 5, 15, 9, 30)
const after = (ms: number) => new Date(now.getTime() + ms)
const valid = { category: 'plumbing', location: 'unit', priority: 'normal', title: 'Fuga en cocina', description: 'Gotea el sifón del fregadero.' }
const fresh = (): Ticket => buildTicket(validateOk(), now, () => 'ABC')

function validateOk() {
  const result = validateTicket(valid)
  if (!result.ok) throw new Error('inválido')
  return result.data
}

describe('máquina de estados', () => {
  it('permite solo el flujo abierto → en proceso → resuelto → cerrado o reabierto', () => {
    expect(canTransition('open', 'inProgress')).toBe(true)
    expect(canTransition('inProgress', 'resolved')).toBe(true)
    expect(canTransition('resolved', 'closed')).toBe(true)
    expect(canTransition('resolved', 'open')).toBe(true)
    expect(canTransition('open', 'resolved')).toBe(false)
    expect(canTransition('open', 'closed')).toBe(false)
    expect(canTransition('inProgress', 'open')).toBe(false)
    expect(canTransition('closed', 'open')).toBe(false)
  })
  it('advanceTicket rechaza transiciones inválidas y registra la nota', () => {
    const ticket = fresh()
    expect(advanceTicket(ticket, 'closed', now)).toBeNull()
    const next = advanceTicket(ticket, 'inProgress', after(1000), { en: 'a', es: 'b' })
    expect(next?.status).toBe('inProgress')
    expect(next?.history.at(-1)).toMatchObject({ status: 'inProgress', note: { en: 'a', es: 'b' } })
  })
})

describe('validateTicket', () => {
  it('acepta datos válidos', () => {
    expect(validateTicket(valid).ok).toBe(true)
  })
  it('devuelve un error por campo', () => {
    const result = validateTicket({ ...valid, title: '', description: 'corto', category: 'otra' })
    expect(result).toEqual({ ok: false, errors: { title: 'required', description: 'tooShort', category: 'invalid' } })
  })
  it('rechaza textos demasiado largos', () => {
    const result = validateTicket({ ...valid, title: 'x'.repeat(81) })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors.title).toBe('tooLong')
  })
})

describe('buildTicket', () => {
  it('crea un reporte abierto, simulado y válido con id y folio del idGen', () => {
    const ticket = fresh()
    expect(ticket).toMatchObject({ id: 'tk-ABC', folio: 'MNT-ABC', status: 'open', simulated: true, createdAt: now.toISOString() })
    expect(ticket.history).toEqual([{ status: 'open', at: now.toISOString() }])
    expect(ticketSchema.safeParse(ticket).success).toBe(true)
  })
})

describe('simulateProgress', () => {
  it('no cambia antes de 2 minutos', () => {
    const ticket = fresh()
    expect(simulateProgress(ticket, after(IN_PROGRESS_AFTER_MS - 1))).toBe(ticket)
  })
  it('pasa a en proceso con nota de la administración', () => {
    const next = simulateProgress(fresh(), after(IN_PROGRESS_AFTER_MS))
    expect(next.status).toBe('inProgress')
    expect(next.history.at(-1)?.note?.es).toBeTruthy()
    expect(next.history.at(-1)?.at).toBe(after(IN_PROGRESS_AFTER_MS).toISOString())
  })
  it('pasa a resuelto a los 10 minutos, aunque se consulte tarde (conserva ambos pasos)', () => {
    const next = simulateProgress(fresh(), after(RESOLVED_AFTER_MS + 60_000))
    expect(next.status).toBe('resolved')
    expect(next.history.map((h) => h.status)).toEqual(['open', 'inProgress', 'resolved'])
  })
  it('es idempotente', () => {
    const resolved = simulateProgress(fresh(), after(RESOLVED_AFTER_MS))
    expect(simulateProgress(resolved, after(RESOLVED_AFTER_MS * 5))).toBe(resolved)
  })
  it('no toca los reportes de ejemplo', () => {
    const [resolved, inProgress] = seedTickets(now)
    expect(simulateProgress(inProgress, after(RESOLVED_AFTER_MS * 100))).toBe(inProgress)
    expect(simulateProgress(resolved, after(RESOLVED_AFTER_MS * 100))).toBe(resolved)
  })
})

describe('calificar, cerrar y reabrir', () => {
  const resolved = () => simulateProgress(fresh(), after(RESOLVED_AFTER_MS))
  it('califica y cierra un reporte resuelto', () => {
    const closed = rateAndClose(resolved(), 4, after(RESOLVED_AFTER_MS + 5000))
    expect(closed).toMatchObject({ status: 'closed', rating: 4 })
  })
  it('rechaza calificaciones fuera de 1..5 y estados que no están resueltos', () => {
    expect(rateAndClose(resolved(), 0, now)).toBeNull()
    expect(rateAndClose(resolved(), 6, now)).toBeNull()
    expect(rateAndClose(resolved(), 2.5, now)).toBeNull()
    expect(rateAndClose(fresh(), 5, now)).toBeNull()
  })
  it('reabrir vuelve a abierto, simulado, sin calificación y con nota', () => {
    const reopened = reopenTicket(resolved(), after(RESOLVED_AFTER_MS + 1000))
    expect(reopened).toMatchObject({ status: 'open', simulated: true })
    expect(reopened?.rating).toBeUndefined()
    expect(reopened?.history.at(-1)?.note?.en).toBeTruthy()
    expect(reopenTicket(fresh(), now)).toBeNull()
  })
  it('un reporte reabierto avanza de nuevo contando desde la reapertura', () => {
    const reopenedAt = after(RESOLVED_AFTER_MS + 1000)
    const reopened = reopenTicket(resolved(), reopenedAt)!
    expect(simulateProgress(reopened, new Date(reopenedAt.getTime() + 1000))).toBe(reopened)
    expect(simulateProgress(reopened, new Date(reopenedAt.getTime() + IN_PROGRESS_AFTER_MS)).status).toBe('inProgress')
  })
  it('reabrir un reporte de ejemplo lo hace simulado', () => {
    const [seedResolved] = seedTickets(now)
    expect(reopenTicket(seedResolved, now)?.simulated).toBe(true)
  })
})

describe('seedTickets y listado', () => {
  it('trae un reporte resuelto y uno en proceso, válidos y relativos a now', () => {
    const seed = seedTickets(now)
    expect(seed.map((t) => t.status)).toEqual(['resolved', 'inProgress'])
    expect(seed.every((t) => ticketSchema.safeParse(t).success)).toBe(true)
    expect(new Date(seed[0].createdAt) < now).toBe(true)
    expect(seedTickets(new Date(2027, 0, 1))[0].createdAt).not.toBe(seed[0].createdAt)
  })
  it('los guardados reemplazan al de ejemplo con el mismo id y el más reciente va primero', () => {
    const seed = seedTickets(now)
    const own = { ...seed[1], status: 'resolved' as const }
    const created = fresh()
    const list = allTickets(seed, [own, created])
    expect(list.map((t) => t.id)).toEqual(['tk-ABC', 'seed-ticket-2', 'seed-ticket-1'])
    expect(list.find((t) => t.id === 'seed-ticket-2')?.status).toBe('resolved')
  })
  it('cuenta como abiertos los abiertos y en proceso', () => {
    expect(openTicketCount(seedTickets(now))).toBe(1)
    expect(openTicketCount([fresh(), ...seedTickets(now)])).toBe(2)
  })
})

describe('estado', () => {
  it('saveTicket crea y luego reemplaza por id', () => {
    const ticket = fresh()
    const saved = portalReducer(emptyState, { type: 'saveTicket', ticket })
    expect(saved.tickets).toEqual([ticket])
    const updated = portalReducer(saved, { type: 'saveTicket', ticket: { ...ticket, status: 'inProgress' } })
    expect(updated.tickets).toHaveLength(1)
    expect(updated.tickets[0].status).toBe('inProgress')
  })
  it('un estado guardado por fases previas (sin servicios) sigue siendo válido', () => {
    // Forma exacta que guardaron las fases 11 a 13: sin campos de servicios.
    const legacy = { version: 1, bookings: [], readNoticeIds: ['a'], notices: [], payments: [] }
    const parsed = parsePortalState(legacy)
    expect(parsed).toEqual({ ...legacy, tickets: [], visitors: [], pickedUpPackageIds: [] })
  })
  it('un reporte guardado sobrevive a JSON', () => {
    const state = portalReducer(emptyState, { type: 'saveTicket', ticket: fresh() })
    expect(parsePortalState(JSON.parse(JSON.stringify(state)))).toEqual(state)
  })
})
