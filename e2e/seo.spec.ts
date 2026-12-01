import { expect, test } from '@playwright/test'

// No depende del tamaño de pantalla: solo en escritorio.
test.skip(({ isMobile }) => isMobile, 'SEO solo en escritorio')

// Sin meta robots el buscador indexa por defecto (caso de la home).
async function robots(page: import('@playwright/test').Page) {
  const meta = page.locator('meta[name="robots"]')
  return (await meta.count()) === 0 ? 'index, follow' : meta.getAttribute('content')
}

test('home y «Sobre esta demo» se indexan; desarrollos y unidades no', async ({ page }) => {
  for (const [path, expected] of [
    ['/en', 'index, follow'],
    ['/es/about-this-demo', 'index, follow'],
    ['/es/developments/lumarel-tulum', 'noindex, nofollow'],
    ['/en/developments/lumarel-tulum/units/A-101', 'noindex, nofollow'],
  ]) {
    await page.goto(path)
    expect(await robots(page), path).toBe(expected)
  }
})

test('el desarrollo publica JSON-LD válido con ApartmentComplex y AggregateOffer', async ({ page }) => {
  await page.goto('/en/developments/obsidia-polanco')
  const json = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)
  expect(json['@graph'].map((n: { '@type': string }) => n['@type'])).toEqual(['ApartmentComplex', 'AggregateOffer'])
})

test('sitemap con las 4 URLs indexables', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text()
  expect(xml.match(/<loc>/g)).toHaveLength(4)
})
