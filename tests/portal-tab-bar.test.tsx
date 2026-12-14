// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PortalProvider from '@/components/residents/PortalProvider'
import PortalTabBar from '@/components/residents/PortalTabBar'
import es from '@/i18n/dictionaries/es'
import { PORTAL_SECTIONS } from '@/lib/residents/sections'
import { emptyState } from '@/lib/residents/state'
import { memoryStorage } from '@/lib/residents/storage'

const nav = vi.hoisted(() => ({ pathname: '/es/residents/visitors' }))
vi.mock('next/navigation', () => ({ usePathname: () => nav.pathname }))

afterEach(cleanup)

const r = es.residents
const { moreTitle, close, ...tabs } = r.tabs
const items = PORTAL_SECTIONS.map((s) => ({ id: s.id, label: r.nav[s.id], href: `/es/residents${s.path}` }))

function setup() {
  return render(
    <PortalProvider storage={memoryStorage(emptyState)} now={() => new Date(2026, 5, 15, 9, 30)}>
      <PortalTabBar
        items={items}
        labels={{ nav: r.nav.label, tabs, moreTitle, close, unreadBadge: r.notices.unreadBadge, pendingBadge: r.packages.pendingBadge }}
      />
    </PortalProvider>,
  )
}

describe('PortalTabBar', () => {
  it('muestra cuatro pestañas y «Más»; el resto de secciones no está en la barra', () => {
    setup()
    const bar = screen.getByRole('navigation', { name: r.nav.label })
    const links = within(bar).getAllByRole('link').map((a) => a.getAttribute('href'))
    expect(links).toEqual(['/es/residents', '/es/residents/amenities', '/es/residents/notices', '/es/residents/payments'])
    expect(within(bar).getByRole('button', { name: /^Más/ })).toBeTruthy()
  })

  it('«Más» abre una hoja con las demás secciones, marca la activa y se cierra con Escape', () => {
    setup()
    const more = screen.getByRole('button', { name: /^Más/ })
    expect(more.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(more)

    const sheet = screen.getByRole('dialog', { name: 'Más servicios' })
    const hrefs = within(sheet).getAllByRole('link').map((a) => a.getAttribute('href'))
    expect(hrefs).toEqual(['/es/residents/services', '/es/residents/visitors', '/es/residents/packages', '/es/residents/directory'])
    // Los paquetes de ejemplo por recoger se cuentan también dentro de la hoja.
    expect(within(sheet).getByRole('img', { name: /por recoger/ })).toBeTruthy()
    expect(within(sheet).getByRole('link', { name: 'Visitas' }).getAttribute('aria-current')).toBe('page')

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('la hoja se cierra al tocar el fondo', () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: /^Más/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
