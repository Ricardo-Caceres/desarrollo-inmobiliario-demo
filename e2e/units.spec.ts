import { expect, test } from '@playwright/test'
import { localContent } from '@/lib/content/local'

const lumarel = localContent.developments[0]
const penthouses = lumarel.units.filter((u) => u.typeId === 'penthouse')

test.describe('disponibilidad', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/es/developments/lumarel-tulum')
  })

  const rows = (page: import('@playwright/test').Page) => page.getByRole('table').locator('tbody tr')

  test('filtra por prototipo y por disponibilidad', async ({ page }) => {
    await expect(rows(page)).toHaveCount(lumarel.units.filter((u) => u.status === 'available').length)

    await page.getByRole('button', { name: 'Penthouse con alberca privada' }).click()
    await expect(rows(page)).toHaveCount(penthouses.filter((u) => u.status === 'available').length)

    await page.getByRole('checkbox', { name: 'Solo disponibles' }).uncheck()
    await expect(rows(page)).toHaveCount(penthouses.length)
  })

  test('de la tabla a la ficha de la unidad más barata', async ({ page }) => {
    const cheapest = lumarel.units.filter((u) => u.status === 'available').sort((a, b) => a.price - b.price)[0]
    await rows(page).first().getByRole('link', { name: /Ver unidad/ }).click()
    await expect(page).toHaveURL(new RegExp(`/units/${cheapest.id}$`))
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Unidad ${cheapest.id}`)
    await expect(page.getByRole('img', { name: /^Plano: / })).toBeVisible()
  })
})

test('la calculadora recalcula al cambiar de plan', async ({ page }) => {
  const unit = lumarel.units.find((u) => u.status === 'available' && u.typeId === 'penthouse')!
  await page.goto(`/en/developments/lumarel-tulum/units/${unit.id}`)
  const calculator = page.getByRole('region', { name: 'Payment calculator' })
  await expect(calculator.getByText('Monthly payment')).toHaveCount(0)

  await calculator.getByText('30 / 40 / 30').click()
  await expect(calculator.getByText('Monthly payment')).toBeVisible()
  await expect(calculator.getByText(/× 18$/)).toBeVisible()
})

test('una unidad vendida no muestra calculadora', async ({ page }) => {
  const sold = lumarel.units.find((u) => u.status === 'sold')!
  await page.goto(`/es/developments/lumarel-tulum/units/${sold.id}`)
  await expect(page.getByText('Esta unidad ya no está disponible.', { exact: false })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Calculadora de pagos' })).toHaveCount(0)
})

test('el visor 3D se carga solo al pedirlo y vuelve al plano 2D', async ({ page }) => {
  const threeRequests: string[] = []
  page.on('request', (r) => {
    if (r.resourceType() === 'script') threeRequests.push(r.url())
  })
  await page.goto('/es/developments/lumarel-tulum/units/A-403')
  await expect(page.getByRole('img', { name: /^Plano: / })).toBeVisible()
  const scriptsBefore = threeRequests.length

  await page.getByRole('button', { name: 'Ver en 3D' }).click()
  await expect(page.locator('canvas')).toBeVisible()
  await expect(page.getByText('Arrastra para girar', { exact: false })).toBeVisible()
  expect(threeRequests.length, 'el 3D descarga su propio chunk al pedirlo').toBeGreaterThan(scriptsBefore)

  await page.getByRole('button', { name: 'Ver plano' }).click()
  await expect(page.getByRole('img', { name: /^Plano: / })).toBeVisible()
})
