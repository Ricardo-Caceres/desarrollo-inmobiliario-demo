import type { ContentRepository } from '@/lib/content/repository'
import { type Lead, type LeadErrors, leadErrors, leadSchema } from './schema'

/** Destino de los leads. En la demo no se envían a ningún lado (ver demoSink). */
export interface LeadSink {
  save(lead: Lead): Promise<void>
}

/** Demo: descarta el lead sin registrarlo, para no guardar datos personales. */
export const demoSink: LeadSink = { save: async () => {} }

export type LeadResponse =
  | { status: 201; body: { ok: true } }
  | { status: 400; body: { ok: false } }
  | { status: 422; body: { ok: false; errors: LeadErrors } }

type Deps = { repository: ContentRepository; sink: LeadSink }

const ok = { status: 201, body: { ok: true } } as const

/** Lógica del POST /api/leads, sin Next: valida, comprueba desarrollo y unidad, y entrega al sink. */
export async function handleLead(body: unknown, { repository, sink }: Deps): Promise<LeadResponse> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { status: 400, body: { ok: false } }
  const input = body as Record<string, unknown>

  // Honeypot: un bot que llena el campo oculto recibe un «éxito» y no se guarda nada.
  if (!(input.website === undefined || input.website === '')) return ok

  const parsed = leadSchema.safeParse(input)
  if (!parsed.success) return { status: 422, body: { ok: false, errors: leadErrors(parsed.error, input) } }
  const lead = parsed.data

  const dev = await repository.getDevelopment(lead.development)
  if (!dev) return { status: 422, body: { ok: false, errors: { development: 'invalid' } } }
  if (lead.unitId && !dev.units.some((u) => u.id === lead.unitId)) {
    return { status: 422, body: { ok: false, errors: { unitId: 'invalid' } } }
  }

  await sink.save(lead)
  return ok
}
