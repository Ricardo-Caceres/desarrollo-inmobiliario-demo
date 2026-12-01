// Cliente mínimo de la Content Delivery API de Contentful, sin SDK: solo lo que el repositorio necesita.

/** Enlace a otra entrada (campo Reference). */
export type EntryLink = { sys: { type: 'Link'; linkType: 'Entry'; id: string } }

/** Con locale=* cada campo llega como { 'en-US': valor, 'es-MX': valor }. */
export type LocalizedFields = Record<string, Record<string, unknown>>

export type Entry = {
  sys: { id: string; type: 'Entry'; contentType: { sys: { id: string } } }
  fields: LocalizedFields
}

type EntriesPage = { items: Entry[]; total: number; skip: number; limit: number }

export type ContentfulConfig = {
  spaceId: string
  accessToken: string
  environment?: string
  /** Inyectable para pruebas. */
  fetch?: typeof fetch
  /** Tamaño de página (máximo de la API: 1000). */
  pageSize?: number
}

export interface ContentfulClient {
  /** Todas las entradas del espacio en todos los idiomas, paginando hasta completar `total`. */
  getAllEntries(): Promise<Entry[]>
}

export function createContentfulClient({
  spaceId,
  accessToken,
  environment = 'master',
  fetch: fetchImpl = fetch,
  pageSize = 1000,
}: ContentfulConfig): ContentfulClient {
  const base = `https://cdn.contentful.com/spaces/${encodeURIComponent(spaceId)}/environments/${encodeURIComponent(environment)}/entries`

  async function page(skip: number): Promise<EntriesPage> {
    const url = `${base}?locale=*&limit=${pageSize}&skip=${skip}&order=sys.createdAt`
    const res = await fetchImpl(url, { headers: { Authorization: `Bearer ${accessToken}` } })
    if (!res.ok) throw new Error(`Contentful respondió ${res.status} al pedir entradas`)
    return res.json() as Promise<EntriesPage>
  }

  return {
    async getAllEntries() {
      const entries: Entry[] = []
      for (let skip = 0; ; skip += pageSize) {
        const { items, total } = await page(skip)
        entries.push(...items)
        if (items.length === 0 || entries.length >= total) return entries
      }
    },
  }
}
