import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/es/developments/lumarel-tulum/units/A-101')
})

test('un envío vacío marca los campos obligatorios', async ({ page }) => {
  await page.getByRole('button', { name: 'Enviar solicitud' }).click()
  await expect(page.getByLabel('Nombre completo')).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByText('Este campo es obligatorio.')).toHaveCount(3)
})

test('un envío válido muestra el aviso de demo y el CTA', async ({ page }) => {
  await page.getByLabel('Nombre completo').fill('Ana Prueba')
  await page.getByLabel('Correo electrónico').fill('ana@example.com')
  await page.getByRole('checkbox', { name: /Acepto que me contacten/ }).check()
  const response = page.waitForResponse((r) => r.url().endsWith('/api/leads'))
  await page.getByRole('button', { name: 'Enviar solicitud' }).click()

  expect((await response).status()).toBe(201)
  await expect(page.getByRole('status')).toContainText('tus datos no se enviaron ni se guardaron')
  await expect(page.getByRole('link', { name: 'Contáctame' }).last()).toHaveAttribute('href', /rick-caceres\.vercel\.app\/es\/contact/)
})

test('WhatsApp en modo demo muestra el mensaje prellenado', async ({ page }) => {
  await page.getByRole('button', { name: 'Escribir por WhatsApp' }).click()
  await expect(page.getByText('Hola, me interesa la unidad A-101 de Lumarel Tulum.', { exact: false })).toBeVisible()
})
