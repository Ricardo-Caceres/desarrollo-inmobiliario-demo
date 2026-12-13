import { expect, test } from '@playwright/test'

// Mismo formato que el selector de día del portal.
const tomorrowLabel = () => {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  return new Intl.DateTimeFormat('es-MX', { weekday: 'short', day: 'numeric', month: 'short' }).format(date)
}

test('reservar un área común, verla en Mis reservas, recargar y cancelar', async ({ page }) => {
  await page.goto('/es/residents/amenities')
  const mine = page.getByRole('region', { name: 'Mis reservas' })
  await expect(mine.getByText('Sky garden').or(mine.getByText('Jardín en las alturas'))).toBeVisible()

  await page.getByRole('button', { name: 'Alberca climatizada' }).click()
  await page.getByRole('button', { name: tomorrowLabel() }).click()
  await page.getByRole('button', { name: /^15:00–16:00/ }).click()
  await page.getByRole('button', { name: 'Confirmar reserva' }).click()

  await expect(page.getByRole('status')).toContainText('Alberca climatizada')
  await expect(mine.getByText('Alberca climatizada')).toBeVisible()
  await expect(mine.getByText('15:00–16:00')).toBeVisible()

  await page.reload()
  await expect(mine.getByText('Alberca climatizada')).toBeVisible()

  await mine.getByRole('listitem').filter({ hasText: 'Alberca climatizada' }).getByRole('button', { name: 'Cancelar' }).click()
  await expect(mine.getByText('Alberca climatizada')).toHaveCount(0)
})
