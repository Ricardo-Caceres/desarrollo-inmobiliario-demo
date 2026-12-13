// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import NeighborNoticeForm from '@/components/residents/NeighborNoticeForm'
import NoticeBoard from '@/components/residents/NoticeBoard'
import PortalNav from '@/components/residents/PortalNav'
import PortalProvider from '@/components/residents/PortalProvider'
import es from '@/i18n/dictionaries/es'
import { memoryStorage } from '@/lib/residents/storage'
import { emptyState } from '@/lib/residents/state'

vi.mock('next/navigation', () => ({ usePathname: () => '/es/residents/notices' }))

afterEach(cleanup)

const fixed = new Date(2026, 5, 8, 8, 0)
const n = es.residents.notices
const TOTAL = 8

function setup(initial: unknown = emptyState) {
  return render(
    <PortalProvider storage={memoryStorage(initial)} now={() => fixed}>
      <PortalNav label="nav" unreadLabel={n.unreadBadge} items={[{ id: 'notices', label: 'Avisos', href: '/es/residents/notices' }]} />
      <NoticeBoard locale="es" dict={es.residents} />
      <NeighborNoticeForm dict={n} />
    </PortalProvider>,
  )
}

const badge = () => screen.queryByRole('img', { name: /sin leer/ })?.textContent

describe('NoticeBoard', () => {
  it('abrir un aviso lo marca leído, baja el contador y muestra el cuerpo', async () => {
    setup()
    await screen.findByRole('button', { name: /Corte de agua programado/ })
    expect(badge()).toBe(String(TOTAL))

    const toggle = screen.getByRole('button', { name: /Corte de agua programado/ })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(within(toggle).getByText(n.unread)).toBeTruthy()
    fireEvent.click(toggle)

    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(within(toggle).queryByText(n.unread)).toBeNull()
    expect(badge()).toBe(String(TOTAL - 1))
    expect(screen.getByText(/Llena tus tinacos/)).toBeTruthy()
  })

  it('marcar todo como leído quita la insignia y deshabilita el botón', async () => {
    setup()
    await screen.findByRole('button', { name: /Corte de agua programado/ })
    fireEvent.click(screen.getByRole('button', { name: n.markAllRead }))
    expect(badge()).toBeUndefined()
    expect((screen.getByRole('button', { name: n.markAllRead }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('filtra por origen y categoría', async () => {
    setup()
    await screen.findByRole('button', { name: /Corte de agua programado/ })
    fireEvent.click(screen.getByRole('button', { name: n.sources.neighbor }))
    expect(screen.queryByRole('button', { name: /Corte de agua programado/ })).toBeNull()
    expect(screen.getByRole('button', { name: /Extravío: llaves/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: n.categories.event }))
    expect(screen.queryByRole('button', { name: /Extravío: llaves/ })).toBeNull()
    expect(screen.getByRole('button', { name: /Convivio de vecinos/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: n.sources.admin }))
    expect(screen.getByText(n.empty)).toBeTruthy()
  })

  it('publicar un aviso lo muestra (leído) y se puede eliminar', async () => {
    setup()
    await screen.findByRole('button', { name: /Corte de agua programado/ })
    fireEvent.change(screen.getByLabelText(n.form.fieldTitle), { target: { value: 'Se vende bicicleta' } })
    fireEvent.change(screen.getByLabelText(n.form.fieldBody), { target: { value: 'Bicicleta de montaña casi nueva, escríbeme.' } })
    fireEvent.click(screen.getByRole('button', { name: n.form.submit }))

    expect((await screen.findByRole('status')).textContent).toBe(n.form.published)
    const card = screen.getByRole('button', { name: /Se vende bicicleta/, expanded: false })
    expect(within(card).queryByText(n.unread)).toBeNull()
    expect(badge()).toBe(String(TOTAL))
    expect((screen.getByLabelText(n.form.fieldTitle) as HTMLInputElement).value).toBe('')

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar aviso: Se vende bicicleta' }))
    expect(screen.queryByRole('button', { name: /Se vende bicicleta/ })).toBeNull()
  })

  it('un error de validación es visible y accesible', async () => {
    setup()
    await screen.findByRole('button', { name: /Corte de agua programado/ })
    fireEvent.change(screen.getByLabelText(n.form.fieldTitle), { target: { value: 'ab' } })
    fireEvent.click(screen.getByRole('button', { name: n.form.submit }))

    const alerts = await screen.findAllByRole('alert')
    expect(alerts.map((a) => a.textContent)).toEqual([n.form.errors.tooShort, n.form.errors.required])
    const title = screen.getByLabelText(n.form.fieldTitle)
    expect(title.getAttribute('aria-invalid')).toBe('true')
    expect(title.getAttribute('aria-describedby')).toBe(alerts[0].id)
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('solo los avisos propios tienen botón eliminar', async () => {
    setup()
    await screen.findByRole('button', { name: /Corte de agua programado/ })
    expect(screen.queryByRole('button', { name: n.delete })).toBeNull()
  })
})
