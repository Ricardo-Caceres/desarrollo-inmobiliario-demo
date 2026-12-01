import 'server-only'
import type { ContentRepository } from './repository'
import { createRepositoryFromEnv } from './select'

let repository: ContentRepository | undefined

// Instancia única; la fuente se elige con CONTENT_SOURCE (ver .env.example).
export function getContentRepository(): ContentRepository {
  repository ??= createRepositoryFromEnv(process.env)
  return repository
}
