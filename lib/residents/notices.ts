import { z } from 'zod'
import type { Notice, NoticeCategory, Resident } from './schema'

export const NEIGHBOR_CATEGORIES = ['event', 'lostFound', 'general'] as const satisfies readonly NoticeCategory[]
export type NoticeFilter = { source?: Notice['source']; category?: NoticeCategory }

/** Vigente si no tiene fin o el fin aún no llega. */
export function isActive(notice: Pick<Notice, 'endsAt'>, now: Date): boolean {
  return !notice.endsAt || new Date(notice.endsAt) > now
}

/** Fijados primero, luego urgentes vigentes y al final por fecha de publicación (más reciente primero). */
export function allNotices(seed: Notice[], own: Notice[], now: Date): Notice[] {
  const rank = (n: Notice) => (n.pinned ? 0 : n.priority === 'urgent' && isActive(n, now) ? 1 : 2)
  return [...seed, ...own].sort(
    (a, b) => rank(a) - rank(b) || b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id),
  )
}

export function filterNotices(list: Notice[], { source, category }: NoticeFilter): Notice[] {
  return list.filter((n) => (!source || n.source === source) && (!category || n.category === category))
}

export function unreadCount(list: Notice[], readIds: string[]): number {
  const read = new Set(readIds)
  return list.filter((n) => !read.has(n.id)).length
}

const neighborNoticeSchema = z.object({
  title: z.string().trim().min(3).max(80),
  body: z.string().trim().min(10).max(600),
  category: z.enum(NEIGHBOR_CATEGORIES),
})
export type NeighborNoticeInput = z.infer<typeof neighborNoticeSchema>
export type NeighborNoticeField = keyof NeighborNoticeInput
/** Códigos que el cliente traduce. */
export type NeighborNoticeErrorCode = 'required' | 'tooShort' | 'tooLong' | 'invalid'
export type NeighborNoticeErrors = Partial<Record<NeighborNoticeField, NeighborNoticeErrorCode>>
export type NeighborNoticeResult =
  | { ok: true; data: NeighborNoticeInput }
  | { ok: false; errors: NeighborNoticeErrors }

const isEmpty = (v: unknown) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '')

/** Valida lo que escribe el vecino; devuelve el primer error por campo. */
export function validateNeighborNotice(input: Record<string, unknown>): NeighborNoticeResult {
  const parsed = neighborNoticeSchema.safeParse(input)
  if (parsed.success) return { ok: true, data: parsed.data }
  const errors: NeighborNoticeErrors = {}
  for (const issue of parsed.error.issues) {
    const field = issue.path[0] as NeighborNoticeField
    if (errors[field]) continue
    errors[field] = isEmpty(input[field])
      ? 'required'
      : issue.code === 'too_small'
        ? 'tooShort'
        : issue.code === 'too_big'
          ? 'tooLong'
          : 'invalid'
  }
  return { ok: false, errors }
}

/** Aviso de vecino: el residente escribe en un solo idioma, así que se guarda igual en ambos. */
export function buildNeighborNotice(input: NeighborNoticeInput, resident: Resident, now: Date): Notice {
  return {
    id: `nt-${now.getTime()}-${resident.id}`,
    source: 'neighbor',
    category: input.category,
    priority: 'normal',
    title: { en: input.title, es: input.title },
    body: { en: input.body, es: input.body },
    authorId: resident.id,
    authorLabel: resident.unit,
    publishedAt: now.toISOString(),
  }
}

/** Los últimos avisos para el inicio: primero los urgentes vigentes, luego por fecha de publicación. */
export function recentNotices(list: Notice[], now: Date, limit: number): Notice[] {
  const urgent = (n: Notice) => n.priority === 'urgent' && isActive(n, now)
  return [...list]
    .sort((a, b) => Number(urgent(b)) - Number(urgent(a)) || b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, limit)
}
