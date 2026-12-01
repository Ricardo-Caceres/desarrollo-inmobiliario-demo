import { describe, expect, it, vi } from 'vitest'
import { createContentfulClient } from '@/lib/content/contentful/client'
import { mapEntries } from '@/lib/content/contentful/mapper'
import { createContentfulRepository } from '@/lib/content/contentful/repository'
import { localContent } from '@/lib/content/local'
import { contentSchema } from '@/lib/content/schema'
import { createRepositoryFromEnv } from '@/lib/content/select'
import { fakeContentfulFetch, toContentfulEntries } from './fixtures/contentful'

const entries = toContentfulEntries(localContent)
const config = { spaceId: 'space', accessToken: 'token', environment: 'staging' }

describe('createContentfulClient', () => {
  it('pide todas las entradas con locale=* y el token como Bearer', async () => {
    const fake = fakeContentfulFetch(entries)
    const all = await createContentfulClient({ ...config, fetch: fake.fetch }).getAllEntries()
    expect(all).toHaveLength(entries.length)
    expect(fake.calls[0].url).toBe(
      'https://cdn.contentful.com/spaces/space/environments/staging/entries?locale=*&limit=1000&skip=0&order=sys.createdAt',
    )
    expect(fake.calls[0].auth).toBe('Bearer token')
  })

  it('pagina hasta completar el total', async () => {
    const fake = fakeContentfulFetch(entries)
    const all = await createContentfulClient({ ...config, fetch: fake.fetch, pageSize: 25 }).getAllEntries()
    expect(all.map((e) => e.sys.id)).toEqual(entries.map((e) => e.sys.id))
    expect(fake.calls).toHaveLength(Math.ceil(entries.length / 25))
  })

  it('lanza si la API responde con error', async () => {
    const fake = fakeContentfulFetch(entries, { status: 401 })
    await expect(createContentfulClient({ ...config, fetch: fake.fetch }).getAllEntries()).rejects.toThrow('401')
  })
})

describe('mapEntries', () => {
  it('reconstruye exactamente el contenido local', () => {
    expect(contentSchema.parse(mapEntries(entries))).toEqual(localContent)
  })

  it('ordena los desarrollos por el campo order, no por posición', () => {
    const reversed = [...entries].reverse()
    expect((mapEntries(reversed) as typeof localContent).developments.map((d) => d.slug)).toEqual([
      'lumarel-tulum',
      'obsidia-polanco',
    ])
  })

  it('lanza con un enlace a una entrada que no existe (p. ej. sin publicar)', () => {
    const broken = entries.filter((e) => e.sys.id !== 'lumarel-tulum--plan--cash')
    expect(() => mapEntries(broken)).toThrow(/lumarel-tulum--plan--cash/)
  })

  it('lanza si no hay exactamente un developer', () => {
    expect(() => mapEntries(entries.filter((e) => e.sys.id !== 'developer'))).toThrow(/developer/)
  })

  it('una traducción faltante la detecta el esquema', () => {
    const copy = structuredClone(entries)
    delete copy.find((e) => e.sys.id === 'developer')!.fields.tagline['es-MX']
    expect(contentSchema.safeParse(mapEntries(copy)).success).toBe(false)
  })
})

describe('createContentfulRepository', () => {
  const setup = () => {
    const fake = fakeContentfulFetch(entries)
    const client = createContentfulClient({ ...config, fetch: fake.fetch })
    return { fake, client, repo: createContentfulRepository(client) }
  }

  it('responde igual que el repositorio local', async () => {
    const { repo } = setup()
    expect(await repo.getDeveloper()).toEqual(localContent.developer)
    expect((await repo.listDevelopments()).map((d) => d.slug)).toEqual(['lumarel-tulum', 'obsidia-polanco'])
    expect(await repo.getDevelopment('obsidia-polanco')).toEqual(localContent.developments[1])
    expect(await repo.getDevelopment('nope')).toBeNull()
  })

  it('pide a Contentful una sola vez por instancia', async () => {
    const { fake, repo } = setup()
    await Promise.all([repo.getDeveloper(), repo.listDevelopments(), repo.getDevelopment('lumarel-tulum')])
    expect(fake.calls).toHaveLength(1)
  })

  it('tras un fallo, el siguiente intento vuelve a pedir', async () => {
    const getAllEntries = vi.fn().mockRejectedValueOnce(new Error('red')).mockResolvedValueOnce(entries)
    const repo = createContentfulRepository({ getAllEntries })
    await expect(repo.getDeveloper()).rejects.toThrow('red')
    expect((await repo.getDeveloper()).name).toBe('Orvale Desarrollos')
    expect(getAllEntries).toHaveBeenCalledTimes(2)
  })
})

describe('createRepositoryFromEnv', () => {
  it('usa el contenido local por defecto', async () => {
    expect((await createRepositoryFromEnv({}).getDeveloper()).name).toBe('Orvale Desarrollos')
  })

  it('con contentful usa las credenciales y el entorno del env', async () => {
    const fake = fakeContentfulFetch(entries)
    const repo = createRepositoryFromEnv(
      { CONTENT_SOURCE: 'contentful', CONTENTFUL_SPACE_ID: 's1', CONTENTFUL_ACCESS_TOKEN: 't1', CONTENTFUL_ENVIRONMENT: '' },
      fake.fetch,
    )
    expect((await repo.listDevelopments()).length).toBe(2)
    expect(fake.calls[0].url).toContain('/spaces/s1/environments/master/')
    expect(fake.calls[0].auth).toBe('Bearer t1')
  })

  it('falla pronto con credenciales faltantes o una fuente desconocida', () => {
    expect(() => createRepositoryFromEnv({ CONTENT_SOURCE: 'contentful', CONTENTFUL_SPACE_ID: 's' })).toThrow(
      'CONTENTFUL_ACCESS_TOKEN',
    )
    expect(() => createRepositoryFromEnv({ CONTENT_SOURCE: 'sanity' })).toThrow('desconocido')
  })
})
