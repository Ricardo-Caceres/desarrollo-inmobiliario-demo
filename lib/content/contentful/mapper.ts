import type { Entry, EntryLink } from './client'

// Convierte las entradas de Contentful en el objeto que valida contentSchema.
// No valida tipos: eso lo hace el esquema, para tener una sola fuente de verdad.

/** Idiomas del sitio → códigos de idioma en Contentful. El primero es el idioma por defecto del espacio. */
export const CONTENTFUL_LOCALES = { en: 'en-US', es: 'es-MX' } as const
const DEFAULT_LOCALE = CONTENTFUL_LOCALES.en

export const CONTENT_TYPES = {
  developer: 'developer',
  development: 'development',
  amenity: 'amenity',
  unitType: 'unitType',
  unit: 'unit',
  paymentPlan: 'paymentPlan',
} as const

type Index = Map<string, Entry>

const typeOf = (e: Entry) => e.sys.contentType.sys.id

/** Campo no localizado (Contentful lo guarda bajo el idioma por defecto). */
function value(entry: Entry, name: string): unknown {
  return entry.fields[name]?.[DEFAULT_LOCALE]
}

function localized(entry: Entry, name: string) {
  const f = entry.fields[name] ?? {}
  return { en: f[CONTENTFUL_LOCALES.en], es: f[CONTENTFUL_LOCALES.es] }
}

function resolve(index: Index, link: unknown, expected: string, from: Entry): Entry {
  const id = (link as EntryLink | undefined)?.sys?.id
  const entry = id ? index.get(id) : undefined
  if (!entry || typeOf(entry) !== expected) {
    throw new Error(`La entrada ${from.sys.id} enlaza a ${id ?? '(vacío)'}, que no es un ${expected} publicado`)
  }
  return entry
}

function resolveAll(index: Index, entry: Entry, name: string, expected: string): Entry[] {
  const links = value(entry, name)
  return Array.isArray(links) ? links.map((l) => resolve(index, l, expected, entry)) : []
}

function mapDevelopment(dev: Entry, index: Index) {
  const unitTypes = resolveAll(index, dev, 'unitTypes', CONTENT_TYPES.unitType)
  const location = value(dev, 'location') as { lat?: number; lon?: number } | undefined
  return {
    slug: value(dev, 'slug'),
    name: value(dev, 'name'),
    city: value(dev, 'city'),
    neighborhood: localized(dev, 'neighborhood'),
    address: localized(dev, 'address'),
    location: { lat: location?.lat, lng: location?.lon },
    status: value(dev, 'status'),
    deliveryDate: value(dev, 'deliveryDate'),
    currency: value(dev, 'currency'),
    tagline: localized(dev, 'tagline'),
    description: localized(dev, 'description'),
    amenities: resolveAll(index, dev, 'amenities', CONTENT_TYPES.amenity).map((a) => ({
      id: value(a, 'key'),
      label: localized(a, 'label'),
    })),
    unitTypes: unitTypes.map((t) => ({
      id: value(t, 'key'),
      name: localized(t, 'name'),
      bedrooms: value(t, 'bedrooms'),
      bathrooms: value(t, 'bathrooms'),
      interiorM2: value(t, 'interiorM2'),
      terraceM2: value(t, 'terraceM2'),
      // Campo JSON: [{ id, kind, label: { en, es }, x, y, w, h }]
      rooms: value(t, 'rooms'),
    })),
    units: resolveAll(index, dev, 'units', CONTENT_TYPES.unit).map((u) => ({
      id: value(u, 'code'),
      typeId: value(resolve(index, value(u, 'unitType'), CONTENT_TYPES.unitType, u), 'key'),
      floor: value(u, 'floor'),
      view: value(u, 'view'),
      price: value(u, 'price'),
      status: value(u, 'status'),
    })),
    paymentPlans: resolveAll(index, dev, 'paymentPlans', CONTENT_TYPES.paymentPlan).map((p) => ({
      id: value(p, 'key'),
      name: localized(p, 'name'),
      downPaymentPct: value(p, 'downPaymentPct'),
      installmentsPct: value(p, 'installmentsPct'),
      onDeliveryPct: value(p, 'onDeliveryPct'),
      installmentsMonths: value(p, 'installmentsMonths'),
      discountPct: value(p, 'discountPct'),
    })),
  }
}

export function mapEntries(entries: Entry[]): unknown {
  const index: Index = new Map(entries.map((e) => [e.sys.id, e]))
  const developers = entries.filter((e) => typeOf(e) === CONTENT_TYPES.developer)
  if (developers.length !== 1) {
    throw new Error(`Se esperaba exactamente 1 entrada developer en Contentful y hay ${developers.length}`)
  }
  const [developer] = developers
  // Orden explícito (campo `order`) para no depender de la fecha de creación.
  const developments = entries
    .filter((e) => typeOf(e) === CONTENT_TYPES.development)
    .sort((a, b) => Number(value(a, 'order') ?? 0) - Number(value(b, 'order') ?? 0))

  return {
    developer: {
      name: value(developer, 'name'),
      tagline: localized(developer, 'tagline'),
      about: localized(developer, 'about'),
    },
    developments: developments.map((d) => mapDevelopment(d, index)),
  }
}
