import { describe, expect, it } from 'vitest'
import { buildAlternates, isIndexablePath, robotsFor, sitemapEntries } from '@/lib/seo'
import { SITE_URL } from '@/lib/site'

describe('buildAlternates', () => {
  it('devuelve en, es y x-default absolutos para la home', () => {
    const { canonical, languages } = buildAlternates('/', 'es')
    expect(canonical).toBe(`${SITE_URL}/es`)
    expect(languages).toEqual({
      en: `${SITE_URL}/en`,
      es: `${SITE_URL}/es`,
      'x-default': `${SITE_URL}/en`,
    })
  })

  it('conserva la ruta en subpáginas', () => {
    expect(buildAlternates('/about-this-demo').languages.es).toBe(`${SITE_URL}/es/about-this-demo`)
  })
})

describe('isIndexablePath', () => {
  it('la home es indexable', () => {
    expect(isIndexablePath('/')).toBe(true)
  })

  it('«Sobre esta demo» también; desarrollos y unidades no', () => {
    expect(isIndexablePath('/about-this-demo/')).toBe(true)
    expect(isIndexablePath('/developments/lumarel-tulum')).toBe(false)
    expect(isIndexablePath('/developments/lumarel-tulum/units/A-101')).toBe(false)
    expect(isIndexablePath('/nope')).toBe(false)
  })
})

describe('robotsFor', () => {
  it('la home es index y las páginas de desarrollo noindex', () => {
    expect(robotsFor('/')).toEqual({ index: true, follow: true })
    expect(robotsFor('/developments/lumarel-tulum')).toEqual({ index: false, follow: false })
  })
})

describe('sitemapEntries', () => {
  it('lista solo home y «Sobre esta demo» en ambos idiomas, con hreflang', () => {
    const entries = sitemapEntries()
    expect(entries.map((e) => e.url)).toEqual([
      `${SITE_URL}/en`,
      `${SITE_URL}/es`,
      `${SITE_URL}/en/about-this-demo`,
      `${SITE_URL}/es/about-this-demo`,
    ])
    expect(entries[3].alternates.languages['x-default']).toBe(`${SITE_URL}/en/about-this-demo`)
  })
})
