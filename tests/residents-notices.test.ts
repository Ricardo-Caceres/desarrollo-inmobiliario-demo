import { describe, expect, it } from 'vitest'
import { DEMO_RESIDENT, seedState } from '@/lib/residents/data'
import {
  allNotices,
  buildNeighborNotice,
  filterNotices,
  isActive,
  recentNotices,
  unreadCount,
  validateNeighborNotice,
} from '@/lib/residents/notices'
import { seedNotices } from '@/lib/residents/notices-data'
import { type Notice, noticeSchema } from '@/lib/residents/schema'
import { emptyState, parsePortalState, portalReducer } from '@/lib/residents/state'

const now = new Date(2026, 5, 15, 9, 30)
const iso = (d: Date) => d.toISOString()
const hoursFrom = (h: number) => new Date(now.getTime() + h * 3_600_000)

const make = (id: string, extra: Partial<Notice> = {}): Notice => ({
  id,
  source: 'admin',
  category: 'general',
  priority: 'normal',
  title: { en: id, es: id },
  body: { en: 'x', es: 'x' },
  publishedAt: iso(hoursFrom(-24)),
  ...extra,
})

describe('isActive', () => {
  it('sin fin siempre vigente; con fin, solo hasta que llega', () => {
    expect(isActive(make('a'), now)).toBe(true)
    expect(isActive(make('a', { endsAt: iso(hoursFrom(1)) }), now)).toBe(true)
    expect(isActive(make('a', { endsAt: iso(hoursFrom(-1)) }), now)).toBe(false)
    expect(isActive(make('a', { endsAt: iso(now) }), now)).toBe(false)
  })
})

describe('allNotices', () => {
  it('ordena fijados, urgentes vigentes y luego por fecha descendente', () => {
    const list = [
      make('old', { publishedAt: iso(hoursFrom(-50)) }),
      make('new', { publishedAt: iso(hoursFrom(-2)) }),
      make('urgent', { priority: 'urgent', publishedAt: iso(hoursFrom(-30)), endsAt: iso(hoursFrom(5)) }),
      make('pinned', { pinned: true, publishedAt: iso(hoursFrom(-90)) }),
      make('urgent-ended', { priority: 'urgent', publishedAt: iso(hoursFrom(-10)), endsAt: iso(hoursFrom(-1)) }),
    ]
    const ids = allNotices(list.slice(0, 3), list.slice(3), now).map((n) => n.id)
    expect(ids).toEqual(['pinned', 'urgent', 'new', 'urgent-ended', 'old'])
  })
  it('no muta las entradas', () => {
    const seed = [make('b'), make('a', { publishedAt: iso(hoursFrom(-1)) })]
    allNotices(seed, [], now)
    expect(seed.map((n) => n.id)).toEqual(['b', 'a'])
  })
})

describe('filterNotices / unreadCount / recentNotices', () => {
  const list = [
    make('a', { source: 'admin', category: 'water' }),
    make('b', { source: 'neighbor', category: 'event' }),
    make('c', { source: 'neighbor', category: 'lostFound' }),
  ]
  it('filtra por origen y categoría, combinables', () => {
    expect(filterNotices(list, {}).map((n) => n.id)).toEqual(['a', 'b', 'c'])
    expect(filterNotices(list, { source: 'neighbor' }).map((n) => n.id)).toEqual(['b', 'c'])
    expect(filterNotices(list, { category: 'water' }).map((n) => n.id)).toEqual(['a'])
    expect(filterNotices(list, { source: 'neighbor', category: 'water' })).toEqual([])
  })
  it('cuenta los no leídos e ignora ids desconocidos', () => {
    expect(unreadCount(list, [])).toBe(3)
    expect(unreadCount(list, ['a', 'zzz'])).toBe(2)
    expect(unreadCount(list, ['a', 'b', 'c'])).toBe(0)
  })
  it('recientes: urgente vigente primero y luego los más nuevos', () => {
    const items = [
      make('n1', { publishedAt: iso(hoursFrom(-1)) }),
      make('n2', { publishedAt: iso(hoursFrom(-2)) }),
      make('n3', { publishedAt: iso(hoursFrom(-3)) }),
      make('u', { priority: 'urgent', publishedAt: iso(hoursFrom(-40)) }),
    ]
    expect(recentNotices(items, now, 3).map((n) => n.id)).toEqual(['u', 'n1', 'n2'])
  })
})

describe('validateNeighborNotice', () => {
  const valid = { title: 'Fiesta en el jardín', body: 'Este sábado a las 5 pm, todos invitados.', category: 'event' }
  it('acepta una entrada válida y recorta espacios', () => {
    const result = validateNeighborNotice({ ...valid, title: '  Fiesta  ' })
    expect(result).toEqual({ ok: true, data: { ...valid, title: 'Fiesta' } })
  })
  it('devuelve un código por campo', () => {
    expect(validateNeighborNotice({ title: '', body: '   ', category: 'event' })).toEqual({
      ok: false,
      errors: { title: 'required', body: 'required' },
    })
    expect(validateNeighborNotice({ ...valid, title: 'ab', body: 'corto' })).toEqual({
      ok: false,
      errors: { title: 'tooShort', body: 'tooShort' },
    })
    expect(validateNeighborNotice({ ...valid, title: 'x'.repeat(81), body: 'y'.repeat(601) })).toEqual({
      ok: false,
      errors: { title: 'tooLong', body: 'tooLong' },
    })
  })
  it('límites exactos: título 3 y 80, cuerpo 10 y 600', () => {
    expect(validateNeighborNotice({ ...valid, title: 'x'.repeat(3), body: 'y'.repeat(10) }).ok).toBe(true)
    expect(validateNeighborNotice({ ...valid, title: 'x'.repeat(80), body: 'y'.repeat(600) }).ok).toBe(true)
  })
  it('los vecinos no pueden usar categorías de la administración', () => {
    for (const category of ['water', 'maintenance', 'security', 'assembly', 'nope']) {
      expect(validateNeighborNotice({ ...valid, category })).toEqual({ ok: false, errors: { category: 'invalid' } })
    }
    for (const category of ['event', 'lostFound', 'general']) expect(validateNeighborNotice({ ...valid, category }).ok).toBe(true)
  })
})

describe('buildNeighborNotice', () => {
  it('guarda el mismo texto en ambos idiomas y es un aviso válido de vecino', () => {
    const notice = buildNeighborNotice({ title: 'Hola', body: 'Mensaje largo', category: 'general' }, DEMO_RESIDENT, now)
    expect(notice.title).toEqual({ en: 'Hola', es: 'Hola' })
    expect(notice.body.en).toBe(notice.body.es)
    expect(notice).toMatchObject({ source: 'neighbor', authorId: DEMO_RESIDENT.id, authorLabel: DEMO_RESIDENT.unit })
    expect(noticeSchema.safeParse(notice).success).toBe(true)
  })
})

describe('seedNotices', () => {
  const seed = seedNotices(now)
  it('son válidos, con ids únicos y ~8', () => {
    expect(seed).toHaveLength(8)
    expect(new Set(seed.map((n) => n.id)).size).toBe(seed.length)
    for (const n of seed) expect(noticeSchema.safeParse(n).success, n.id).toBe(true)
  })
  it('hay un urgente vigente, uno fijado y de ambos orígenes', () => {
    expect(seed.filter((n) => n.priority === 'urgent')).toHaveLength(1)
    expect(seed.filter((n) => n.pinned)).toHaveLength(1)
    expect(new Set(seed.map((n) => n.source))).toEqual(new Set(['admin', 'neighbor']))
    expect(allNotices(seed, [], now)[0].pinned).toBe(true)
  })
  it('las fechas son relativas a now: vigentes hoy y siguen vigentes con otro now', () => {
    const later = new Date(2030, 0, 10, 9)
    for (const date of [now, later]) {
      const list = seedNotices(date)
      expect(list.every((n) => isActive(n, date))).toBe(true)
      expect(list.every((n) => new Date(n.publishedAt) <= date)).toBe(true)
    }
  })
})

describe('compatibilidad con el estado v1 de la Fase 11', () => {
  it('un estado guardado sin campos de avisos sigue siendo válido', () => {
    const v1 = { version: 1, bookings: seedState(now).bookings }
    expect(parsePortalState(JSON.parse(JSON.stringify(v1)))).toEqual({ ...v1, readNoticeIds: [], notices: [], payments: [], tickets: [], visitors: [], pickedUpPackageIds: [] })
  })
  it('rechaza avisos propios mal formados', () => {
    expect(parsePortalState({ ...emptyState, notices: [{ id: 'x' }] })).toBeNull()
  })
})

describe('reducer de avisos', () => {
  const own = make('own', { source: 'neighbor', authorId: DEMO_RESIDENT.id })
  it('markNoticeRead es idempotente', () => {
    const once = portalReducer(emptyState, { type: 'markNoticeRead', noticeId: 'a' })
    expect(once.readNoticeIds).toEqual(['a'])
    expect(portalReducer(once, { type: 'markNoticeRead', noticeId: 'a' })).toBe(once)
  })
  it('markAllNoticesRead une sin duplicar', () => {
    const start = { ...emptyState, readNoticeIds: ['a'] }
    expect(portalReducer(start, { type: 'markAllNoticesRead', noticeIds: ['a', 'b', 'c'] }).readNoticeIds).toEqual(['a', 'b', 'c'])
  })
  it('publishNotice agrega el aviso ya leído y deleteNotice lo quita, sin tocar los de ejemplo', () => {
    const published = portalReducer({ ...emptyState, readNoticeIds: ['seed-notice-1'] }, { type: 'publishNotice', notice: own })
    expect(published.notices).toEqual([own])
    expect(published.readNoticeIds).toEqual(['seed-notice-1', 'own'])
    const deleted = portalReducer(published, { type: 'deleteNotice', noticeId: 'own' })
    expect(deleted.notices).toEqual([])
    expect(deleted.readNoticeIds).toEqual(['seed-notice-1'])
    expect(portalReducer(published, { type: 'deleteNotice', noticeId: 'seed-notice-1' }).notices).toEqual([own])
  })
})
