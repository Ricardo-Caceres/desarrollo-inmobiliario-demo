import { describe, expect, it } from 'vitest'
import { visitorPassSchema } from '@/lib/residents/schema'
import { shareText } from '@/lib/residents/share'
import { emptyState, parsePortalState, portalReducer } from '@/lib/residents/state'
import {
  buildVisitorPass,
  codeFromToken,
  qrPayload,
  sortPasses,
  validateVisitor,
  visitorStatus,
  visitsToday,
} from '@/lib/residents/visitors'

const now = new Date(2026, 5, 15, 9, 30)
const valid = { name: 'Laura Pérez', kind: 'guest', date: '2026-06-15', from: '16:00', to: '18:00', plate: '' }

function build(extra: Partial<typeof valid> = {}, token = 'T1') {
  const result = validateVisitor({ ...valid, ...extra }, now)
  if (!result.ok) throw new Error(JSON.stringify(result.errors))
  return buildVisitorPass(result.data, now, () => token)
}

describe('validateVisitor', () => {
  it('acepta datos válidos y convierte las horas a minutos', () => {
    const result = validateVisitor(valid, now)
    expect(result).toEqual({ ok: true, data: { name: 'Laura Pérez', kind: 'guest', date: '2026-06-15', fromMinute: 960, toMinute: 1080 } })
  })
  it('la placa es opcional pero, si se da, se valida', () => {
    const ok = validateVisitor({ ...valid, plate: 'abc-123' }, now)
    expect(ok.ok && ok.data.plate).toBe('abc-123')
    const bad = validateVisitor({ ...valid, plate: '!!' }, now)
    expect(bad).toEqual({ ok: false, errors: { plate: 'invalid' } })
  })
  it('pide nombre y valida su longitud', () => {
    expect(validateVisitor({ ...valid, name: ' ' }, now)).toEqual({ ok: false, errors: { name: 'required' } })
    expect(validateVisitor({ ...valid, name: 'A' }, now)).toEqual({ ok: false, errors: { name: 'tooShort' } })
  })
  it('exige una ventana horaria coherente', () => {
    expect(validateVisitor({ ...valid, from: '18:00', to: '16:00' }, now)).toEqual({ ok: false, errors: { to: 'window' } })
    expect(validateVisitor({ ...valid, from: '16:00', to: '16:00' }, now)).toEqual({ ok: false, errors: { to: 'window' } })
    expect(validateVisitor({ ...valid, from: '25:00' }, now)).toMatchObject({ ok: false, errors: { from: 'invalid' } })
  })
  it('no admite el pasado: ni días anteriores ni horas que ya terminaron hoy', () => {
    expect(validateVisitor({ ...valid, date: '2026-06-14' }, now)).toEqual({ ok: false, errors: { date: 'past' } })
    expect(validateVisitor({ ...valid, from: '07:00', to: '09:00' }, now)).toEqual({ ok: false, errors: { date: 'past' } })
    // Una ventana que ya empezó pero no termina sigue siendo válida.
    expect(validateVisitor({ ...valid, from: '09:00', to: '10:00' }, now).ok).toBe(true)
  })
  it('admite hasta 30 días adelante', () => {
    expect(validateVisitor({ ...valid, date: '2026-07-15' }, now).ok).toBe(true)
    expect(validateVisitor({ ...valid, date: '2026-07-16' }, now)).toEqual({ ok: false, errors: { date: 'tooFar' } })
  })
  it('rechaza un tipo desconocido', () => {
    expect(validateVisitor({ ...valid, kind: 'otro' }, now)).toMatchObject({ ok: false, errors: { kind: 'invalid' } })
  })
})

describe('código y pase', () => {
  it('el código es de 6 dígitos y determinista para el mismo token', () => {
    expect(codeFromToken('ABC')).toMatch(/^\d{6}$/)
    expect(codeFromToken('ABC')).toBe(codeFromToken('ABC'))
    expect(codeFromToken('ABC')).not.toBe(codeFromToken('ABD'))
  })
  it('buildVisitorPass produce un pase válido con id del idGen', () => {
    const pass = build()
    expect(pass).toMatchObject({ id: 'vp-T1', name: 'Laura Pérez', createdAt: now.toISOString() })
    expect(pass.code).toBe(codeFromToken('T1'))
    expect(visitorPassSchema.safeParse(pass).success).toBe(true)
  })
  it('el QR lleva ORVALE|código|unidad|fecha', () => {
    const pass = build()
    expect(qrPayload(pass, 'T-1001')).toBe(`ORVALE|${pass.code}|T-1001|2026-06-15`)
  })
})

describe('estado derivado', () => {
  const pass = build()
  const at = (h: number, m = 0) => new Date(2026, 5, 15, h, m)
  it('programado antes, activo durante, vencido al terminar', () => {
    expect(visitorStatus(pass, at(15, 59))).toBe('scheduled')
    expect(visitorStatus(pass, at(16))).toBe('active')
    expect(visitorStatus(pass, at(17, 59))).toBe('active')
    expect(visitorStatus(pass, at(18))).toBe('expired')
  })
  it('revocado manda sobre cualquier hora', () => {
    expect(visitorStatus({ ...pass, revokedAt: now.toISOString() }, at(16, 30))).toBe('revoked')
  })
  it('sortPasses pone activos y próximos antes que vencidos y revocados', () => {
    const expired = { ...build({ from: '09:00', to: '10:00' }, 'T2'), date: '2026-06-14' }
    const revoked = { ...build({}, 'T3'), revokedAt: now.toISOString() }
    const later = build({ date: '2026-06-20' }, 'T4')
    const list = sortPasses([revoked, expired, later, pass], now)
    expect(list.map((p) => p.id)).toEqual(['vp-T1', 'vp-T4', 'vp-T2', 'vp-T3'])
  })
  it('visitsToday cuenta solo las de hoy que siguen vigentes', () => {
    const revoked = { ...build({}, 'T3'), revokedAt: now.toISOString() }
    const tomorrow = build({ date: '2026-06-16' }, 'T4')
    expect(visitsToday([pass, revoked, tomorrow], now)).toBe(1)
    expect(visitsToday([pass], at(18))).toBe(0)
  })
})

describe('estado del portal', () => {
  it('addVisitor y revokeVisitor (idempotente)', () => {
    const pass = build()
    const added = portalReducer(emptyState, { type: 'addVisitor', pass })
    expect(added.visitors).toEqual([pass])
    const revoked = portalReducer(added, { type: 'revokeVisitor', passId: pass.id, at: '2026-06-15T10:00:00.000Z' })
    expect(revoked.visitors[0].revokedAt).toBe('2026-06-15T10:00:00.000Z')
    const again = portalReducer(revoked, { type: 'revokeVisitor', passId: pass.id, at: '2026-06-15T11:00:00.000Z' })
    expect(again.visitors[0].revokedAt).toBe('2026-06-15T10:00:00.000Z')
  })
  it('un estado previo sin visitas sigue siendo válido', () => {
    const legacy = { version: 1, bookings: [], payments: [] }
    expect(parsePortalState(legacy)?.visitors).toEqual([])
  })
})

describe('shareText', () => {
  it('usa la hoja nativa si existe', async () => {
    const calls: unknown[] = []
    const outcome = await shareText('t', 'x', { share: async (d) => void calls.push(d), writeText: async () => Promise.reject(new Error('no')) })
    expect(outcome).toBe('shared')
    expect(calls).toEqual([{ title: 't', text: 'x' }])
  })
  it('copia al portapapeles si no hay hoja nativa', async () => {
    const copied: string[] = []
    expect(await shareText('t', 'x', { writeText: async (s) => void copied.push(s) })).toBe('copied')
    expect(copied).toEqual(['x'])
  })
  it('si la hoja nativa falla, intenta copiar; si el usuario cancela, no copia', async () => {
    const copied: string[] = []
    const writeText = async (s: string) => void copied.push(s)
    expect(await shareText('t', 'x', { share: async () => Promise.reject(new Error('boom')), writeText })).toBe('copied')
    const abort = new DOMException('cancelado', 'AbortError')
    expect(await shareText('t', 'y', { share: async () => Promise.reject(abort), writeText })).toBe('cancelled')
    expect(copied).toEqual(['x'])
  })
  it('sin ninguna capacidad no está disponible', async () => {
    expect(await shareText('t', 'x', {})).toBe('unavailable')
    expect(await shareText('t', 'x', { writeText: async () => Promise.reject(new Error('no')) })).toBe('unavailable')
  })
})
