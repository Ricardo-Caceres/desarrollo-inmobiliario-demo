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

test('publicar un aviso, verlo tras recargar y eliminarlo', async ({ page }) => {
  await page.goto('/es/residents/notices')
  await expect(page.getByRole('button', { name: /Corte de agua programado/ })).toBeVisible()

  await page.getByLabel('Título').fill('Se vende bicicleta')
  await page.getByLabel('Mensaje').fill('Bicicleta de montaña casi nueva, escríbeme.')
  await page.getByRole('button', { name: 'Publicar aviso' }).click()
  await expect(page.getByRole('status')).toHaveText('Tu aviso fue publicado.')

  await page.reload()
  // El nombre del botón empieza por la categoría; aria-expanded lo distingue del botón Eliminar.
  const card = page.getByRole('button', { name: /Se vende bicicleta/, expanded: false })
  await expect(card).toBeVisible()

  await page.getByRole('button', { name: 'Eliminar aviso: Se vende bicicleta' }).click()
  await expect(card).toHaveCount(0)
})

test('pagar el cargo vencido con tarjeta simulada y ver el recibo', async ({ page }) => {
  await page.goto('/es/residents/payments')
  const summary = page.getByRole('region', { name: 'Resumen de cuenta' })
  await expect(summary.getByText('Saldo por pagar')).toBeVisible()

  await page.getByRole('checkbox', { name: /Cuota de mantenimiento · /, checked: false }).first().check()
  await page.getByRole('button', { name: 'Pagar seleccionados' }).click()
  await expect(page.getByText('no se pide número de tarjeta')).toBeVisible()
  await page.getByRole('button', { name: 'Pagar (simulado)' }).click()

  await expect(page.getByRole('status')).toContainText('Pago registrado (simulado)')
  await expect(page.getByRole('article')).toContainText('Recibo de pago')

  await page.reload()
  await expect(page.getByRole('region', { name: 'Historial de pagos' }).getByRole('listitem')).toHaveCount(6)
})

test('crear un reporte de mantenimiento y verlo tras recargar', async ({ page }) => {
  await page.goto('/es/residents/services')
  await expect(page.getByText('Leak under the bathroom sink')).toBeVisible()

  await page.getByLabel('Título').fill('Foco fundido en pasillo')
  await page.getByLabel('Descripción').fill('El foco del pasillo del piso 10 no enciende.')
  await page.getByRole('button', { name: 'Enviar reporte' }).click()
  await expect(page.getByRole('status')).toContainText('Se creó el reporte MNT-')

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Foco fundido en pasillo' })).toBeVisible()
})

test('crear un pase de visita con QR y revocarlo', async ({ page }) => {
  await page.goto('/es/residents/visitors')
  await page.getByLabel('Nombre del visitante').fill('Laura Pérez')
  await page.getByLabel('Desde').fill('00:00')
  await page.getByLabel('Hasta').fill('23:59')
  await page.getByRole('button', { name: 'Crear pase' }).click()
  await expect(page.getByRole('status')).toContainText('Pase creado para Laura Pérez')

  const card = page.getByRole('listitem').filter({ hasText: 'Laura Pérez' })
  await expect(card.getByRole('img', { name: 'Código QR de Laura Pérez' }).locator('svg')).toBeVisible()
  await card.getByRole('button', { name: 'Revocar pase de Laura Pérez' }).click()
  await expect(card.getByText('Revocado')).toBeVisible()
})

test('marcar un paquete como recogido baja la insignia de la navegación', async ({ page }) => {
  await page.goto('/es/residents/packages')
  const badge = page.getByRole('navigation', { name: 'Portal de residentes' }).getByRole('img', { name: /por recoger/ })
  await expect(badge).toHaveText('2')
  await page.getByRole('button', { name: /Marcar como recogido: Amazon/ }).click()
  await expect(badge).toHaveText('1')

  await page.reload()
  await expect(badge).toHaveText('1')
})

test('el directorio muestra contactos y el reglamento se despliega', async ({ page }) => {
  await page.goto('/es/residents/directory')
  await expect(page.getByRole('link', { name: 'Llamar a Emergencias' })).toHaveAttribute('href', 'tel:911')
  // «Mascotas» también aparece en otros textos; se abre el <summary> de esa sección.
  await page.locator('summary', { hasText: 'Mascotas' }).click()
  await expect(page.getByText('Hasta dos mascotas por unidad')).toBeVisible()
  await expect(page.getByText('Demo: no disponible').first()).toBeVisible()
})
