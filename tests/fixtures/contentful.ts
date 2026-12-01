import type { Entry } from '@/lib/content/contentful/client'
import { CONTENT_TYPES, CONTENTFUL_LOCALES } from '@/lib/content/contentful/mapper'
import type { Content, LocalizedText } from '@/lib/content/schema'

// Doble de Contentful: convierte el contenido local en entradas como las devuelve la CDA con locale=*.

const DEFAULT = CONTENTFUL_LOCALES.en
const plain = (v: unknown) => ({ [DEFAULT]: v })
const loc = (t: LocalizedText) => ({ [CONTENTFUL_LOCALES.en]: t.en, [CONTENTFUL_LOCALES.es]: t.es })
const link = (id: string) => ({ sys: { type: 'Link' as const, linkType: 'Entry' as const, id } })

function entry(id: string, contentType: string, fields: Entry['fields']): Entry {
  return { sys: { id, type: 'Entry', contentType: { sys: { id: contentType } } }, fields }
}

export function toContentfulEntries(content: Content): Entry[] {
  const entries: Entry[] = [
    entry('developer', CONTENT_TYPES.developer, {
      name: plain(content.developer.name),
      tagline: loc(content.developer.tagline),
      about: loc(content.developer.about),
    }),
  ]
  content.developments.forEach((dev, order) => {
    const id = (kind: string, key: string) => `${dev.slug}--${kind}--${key}`
    dev.amenities.forEach((a) => entries.push(entry(id('amenity', a.id), CONTENT_TYPES.amenity, { key: plain(a.id), label: loc(a.label) })))
    dev.unitTypes.forEach((t) =>
      entries.push(
        entry(id('type', t.id), CONTENT_TYPES.unitType, {
          key: plain(t.id),
          name: loc(t.name),
          bedrooms: plain(t.bedrooms),
          bathrooms: plain(t.bathrooms),
          interiorM2: plain(t.interiorM2),
          terraceM2: plain(t.terraceM2),
          rooms: plain(t.rooms),
        }),
      ),
    )
    dev.units.forEach((u) =>
      entries.push(
        entry(id('unit', u.id), CONTENT_TYPES.unit, {
          code: plain(u.id),
          unitType: plain(link(id('type', u.typeId))),
          floor: plain(u.floor),
          view: plain(u.view),
          price: plain(u.price),
          status: plain(u.status),
        }),
      ),
    )
    dev.paymentPlans.forEach((p) =>
      entries.push(
        entry(id('plan', p.id), CONTENT_TYPES.paymentPlan, {
          key: plain(p.id),
          name: loc(p.name),
          downPaymentPct: plain(p.downPaymentPct),
          installmentsPct: plain(p.installmentsPct),
          onDeliveryPct: plain(p.onDeliveryPct),
          installmentsMonths: plain(p.installmentsMonths),
          discountPct: plain(p.discountPct),
        }),
      ),
    )
    entries.push(
      entry(dev.slug, CONTENT_TYPES.development, {
        order: plain(order),
        slug: plain(dev.slug),
        name: plain(dev.name),
        city: plain(dev.city),
        neighborhood: loc(dev.neighborhood),
        address: loc(dev.address),
        location: plain({ lat: dev.location.lat, lon: dev.location.lng }),
        status: plain(dev.status),
        deliveryDate: plain(dev.deliveryDate),
        currency: plain(dev.currency),
        tagline: loc(dev.tagline),
        description: loc(dev.description),
        amenities: plain(dev.amenities.map((a) => link(id('amenity', a.id)))),
        unitTypes: plain(dev.unitTypes.map((t) => link(id('type', t.id)))),
        units: plain(dev.units.map((u) => link(id('unit', u.id)))),
        paymentPlans: plain(dev.paymentPlans.map((p) => link(id('plan', p.id)))),
      }),
    )
  })
  return entries
}

/** fetch falso que sirve `entries` paginadas como la CDA y registra cada petición. */
export function fakeContentfulFetch(entries: Entry[], { status = 200 } = {}) {
  const calls: { url: string; auth: string | null }[] = []
  const fetchImpl = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input))
    calls.push({ url: url.toString(), auth: new Headers(init?.headers).get('Authorization') })
    if (status !== 200) return new Response('{}', { status })
    const skip = Number(url.searchParams.get('skip'))
    const limit = Number(url.searchParams.get('limit'))
    const items = entries.slice(skip, skip + limit)
    return Response.json({ items, total: entries.length, skip, limit })
  }
  return { fetch: fetchImpl as typeof fetch, calls }
}
