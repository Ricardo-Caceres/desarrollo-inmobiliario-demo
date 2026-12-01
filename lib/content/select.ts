import { createContentfulClient } from './contentful/client'
import { createContentfulRepository } from './contentful/repository'
import { createLocalRepository } from './local-repository'
import type { ContentRepository } from './repository'

type Env = Record<string, string | undefined>

/** CONTENT_SOURCE=local (por defecto) o contentful; con contentful, faltar una credencial es un error de configuración. */
export function createRepositoryFromEnv(env: Env, fetchImpl?: typeof fetch): ContentRepository {
  const source = env.CONTENT_SOURCE || 'local'
  if (source === 'local') return createLocalRepository()
  if (source !== 'contentful') throw new Error(`CONTENT_SOURCE desconocido: ${source} (usa local o contentful)`)

  const missing = ['CONTENTFUL_SPACE_ID', 'CONTENTFUL_ACCESS_TOKEN'].filter((k) => !env[k])
  if (missing.length > 0) throw new Error(`CONTENT_SOURCE=contentful requiere ${missing.join(' y ')}`)
  return createContentfulRepository(
    createContentfulClient({
      spaceId: env.CONTENTFUL_SPACE_ID!,
      accessToken: env.CONTENTFUL_ACCESS_TOKEN!,
      environment: env.CONTENTFUL_ENVIRONMENT || undefined,
      fetch: fetchImpl,
    }),
  )
}
