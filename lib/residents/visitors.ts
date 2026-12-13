import { z } from 'zod'
import { addDays, dateTimeAt, timeToMinutes, toDateKey } from './dates'
import { VISITOR_KINDS, type VisitorPass } from './schema'
import { type FieldErrorCode, fieldErrors } from './validation'

export const MAX_ADVANCE_DAYS = 30

export type VisitorStatus = 'scheduled' | 'active' | 'expired' | 'revoked'

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const PLATE = /^[A-Za-z0-9-]{5,8}$/

// El residente captura horas 'HH:MM'; la placa es opcional.
const visitorInputSchema = z.object({
  name: z.string().trim().min(2).max(60),
  kind: z.enum(VISITOR_KINDS),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  from: z.string().regex(TIME),
  to: z.string().regex(TIME),
  plate: z.string().trim().regex(PLATE).optional(),
})
export type VisitorInput = {
  name: string
  kind: VisitorPass['kind']
  date: string
  fromMinute: number
  toMinute: number
  plate?: string
}
export type VisitorField = 'name' | 'kind' | 'date' | 'from' | 'to' | 'plate'
export type VisitorErrorCode = FieldErrorCode | 'past' | 'tooFar' | 'window'
export type VisitorErrors = Partial<Record<VisitorField, VisitorErrorCode>>
export type VisitorResult = { ok: true; data: VisitorInput } | { ok: false; errors: VisitorErrors }

/** Valida el formulario: horario coherente, no en el pasado y hasta 30 días adelante. */
export function validateVisitor(input: Record<string, unknown>, now: Date): VisitorResult {
  const plate = typeof input.plate === 'string' && input.plate.trim() === '' ? undefined : input.plate
  const parsed = visitorInputSchema.safeParse({ ...input, plate })
  if (!parsed.success) return { ok: false, errors: fieldErrors<VisitorField>(parsed.error, input) }
  const { from, to, date, ...rest } = parsed.data
  const fromMinute = timeToMinutes(from)
  const toMinute = timeToMinutes(to)
  const errors: VisitorErrors = {}
  const today = toDateKey(now)
  if (toMinute <= fromMinute) errors.to = 'window'
  if (date > addDays(today, MAX_ADVANCE_DAYS)) errors.date = 'tooFar'
  else if (date < today || dateTimeAt(date, toMinute) <= now) errors.date = 'past'
  if (Object.keys(errors).length > 0) return { ok: false, errors }
  return { ok: true, data: { ...rest, date, fromMinute, toMinute } }
}

/** Hash FNV-1a del token a un código de 6 dígitos: determinista, sin azar. */
export function codeFromToken(token: string): string {
  let hash = 0x811c9dc5
  for (const char of token) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0
  return String(hash % 1_000_000).padStart(6, '0')
}

/** Pase nuevo; `idGen` aporta el token único del id y del código. */
export function buildVisitorPass(input: VisitorInput, now: Date, idGen: () => string): VisitorPass {
  const token = idGen()
  return { id: `vp-${token}`, ...input, code: codeFromToken(token), createdAt: now.toISOString() }
}

/** Derivado de la hora: revocado > vencido > activo > programado. */
export function visitorStatus(pass: VisitorPass, now: Date): VisitorStatus {
  if (pass.revokedAt) return 'revoked'
  if (now >= dateTimeAt(pass.date, pass.toMinute)) return 'expired'
  return now >= dateTimeAt(pass.date, pass.fromMinute) ? 'active' : 'scheduled'
}

/** Contenido del QR que lee la caseta. */
export const qrPayload = (pass: VisitorPass, unit: string): string => `ORVALE|${pass.code}|${unit}|${pass.date}`

const RANK: Record<VisitorStatus, number> = { active: 0, scheduled: 1, expired: 2, revoked: 3 }

/** Activos y próximos primero (por fecha y hora); vencidos y revocados al final. */
export function sortPasses(passes: VisitorPass[], now: Date): VisitorPass[] {
  const when = (p: VisitorPass) => `${p.date}${String(p.fromMinute).padStart(4, '0')}`
  return [...passes].sort(
    (a, b) => RANK[visitorStatus(a, now)] - RANK[visitorStatus(b, now)] || when(a).localeCompare(when(b)) || a.id.localeCompare(b.id),
  )
}

/** Visitas de hoy que aún cuentan (ni revocadas ni vencidas). */
export function visitsToday(passes: VisitorPass[], now: Date): number {
  const today = toDateKey(now)
  return passes.filter((p) => p.date === today && ['active', 'scheduled'].includes(visitorStatus(p, now))).length
}
