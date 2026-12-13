import { expect, test } from '@playwright/test'

test('la raíz redirige a /en y el footer lleva el aviso de demo', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/en$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('contentinfo')).toContainText('Fictional demo project — designed and built by Ricardo Cáceres')
})

test('de la home a un desarrollo y cambio de idioma conservando la ruta', async ({ page }) => {
  await page.goto('/en')
  await page.getByRole('link', { name: 'Lumarel Tulum' }).click()
  await expect(page).toHaveURL(/\/en\/developments\/lumarel-tulum$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Lumarel Tulum' })).toBeVisible()

  await page.getByRole('navigation', { name: 'Language' }).getByRole('link', { name: 'ES' }).click()
  await expect(page).toHaveURL(/\/es\/developments\/lumarel-tulum$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  await expect(page.getByRole('heading', { name: 'Disponibilidad' })).toBeVisible()
})

test('una ruta inexistente responde 404', async ({ page }) => {
  const res = await page.goto('/en/no-existe')
  expect(res?.status()).toBe(404)
})

for (const path of ['/en', '/es/about-this-demo', '/es/residents', '/en/residents/amenities', '/es/residents/notices', '/en/residents/payments', '/es/residents/services', '/en/residents/visitors', '/es/residents/packages', '/en/residents/directory', '/es/developments/lumarel-tulum', '/en/developments/obsidia-polanco/units/T-1001']) {
  test(`sin desbordes horizontales en ${path}`, async ({ page }) => {
    await page.goto(path)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })
}
