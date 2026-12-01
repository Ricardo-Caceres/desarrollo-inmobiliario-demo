import type { ContentRepository } from '../repository'
import { type Content, contentSchema } from '../schema'
import type { ContentfulClient } from './client'
import { mapEntries } from './mapper'

/**
 * Repositorio sobre Contentful. Carga y valida todo el contenido una vez por instancia
 * (el sitio se genera en el build); si la carga falla, el siguiente intento vuelve a pedirlo.
 */
export function createContentfulRepository(client: ContentfulClient): ContentRepository {
  let content: Promise<Content> | undefined

  const load = () => {
    content ??= client
      .getAllEntries()
      .then((entries) => contentSchema.parse(mapEntries(entries)))
      .catch((error: unknown) => {
        content = undefined
        throw error
      })
    return content
  }

  return {
    getDeveloper: async () => (await load()).developer,
    listDevelopments: async () => (await load()).developments,
    getDevelopment: async (slug) => (await load()).developments.find((d) => d.slug === slug) ?? null,
  }
}
