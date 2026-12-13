// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PackageList from '@/components/residents/PackageList'
import PortalNav from '@/components/residents/PortalNav'
import PortalProvider from '@/components/residents/PortalProvider'
import ServiceCards from '@/components/residents/ServiceCards'
import TicketForm from '@/components/residents/TicketForm'
import TicketList from '@/components/residents/TicketList'
import VisitorForm from '@/components/residents/VisitorForm'
import VisitorPasses from '@/components/residents/VisitorPasses'
import es from '@/i18n/dictionaries/es'
import { emptyState } from '@/lib/residents/state'
import { memoryStorage } from '@/lib/residents/storage'
import { codeFromToken } from '@/lib/residents/visitors'

vi.mock('next/navigation', () => ({ usePathname: () => '/es/residents/packages' }))
// El QR real no importa aquí: se comprueba que se pida con el contenido correcto.
const toSvg = vi.fn(async (text: string) => `<svg data-text="${text}"></svg>`)
vi.mock('qrcode', () => ({ toString: (text: string) => toSvg(text) }))

afterEach(() => {
  cleanup()
  toSvg.mockClear()
})

const fixed = new Date(2026, 5, 15, 9, 30)
const r = es.residents

const badge = () => screen.queryByRole('img', { name: /por recoger/ })?.textContent

function setup(ui: React.ReactNode, initial: unknown = emptyState) {
  return render(
    <PortalProvider storage={memoryStorage(initial)} now={() => fixed}>
      <PortalNav label="nav" unreadLabel={r.notices.unreadBadge} pendingLabel={r.packages.pendingBadge} items={[{ id: 'packages', label: 'Paquetería', href: '/es/residents/packages' }]} />
      {ui}
    </PortalProvider>,
  )
}

describe('Reportes', () => {
  it('muestra los reportes de ejemplo y lista el reporte nuevo', async () => {
    setup(
      <>
        <TicketList locale="es" dict={r} />
        <TicketForm dict={r.services} />
      </>,
    )
    await screen.findByText('Leak under the bathroom sink')
    fireEvent.change(screen.getByLabelText(r.services.form.fieldTitle), { target: { value: 'Foco fundido en pasillo' } })
    fireEvent.change(screen.getByLabelText(r.services.form.fieldDescription), { target: { value: 'El foco del pasillo del piso 10 no enciende.' } })
    fireEvent.click(screen.getByRole('button', { name: r.services.form.submit }))

    expect(screen.getByRole('status').textContent).toMatch(/Se creó el reporte MNT-/)
    const created = screen.getByRole('heading', { name: 'Foco fundido en pasillo' }).closest('li')!
    expect(within(created).getAllByText(r.services.statuses.open)).toHaveLength(2) // insignia + historial
    expect((screen.getByLabelText(r.services.form.fieldTitle) as HTMLInputElement).value).toBe('')
  })

  it('valida campos vacíos y los marca como inválidos', async () => {
    setup(<TicketForm dict={r.services} />)
    await waitFor(() => expect((screen.getByRole('button', { name: r.services.form.submit }) as HTMLButtonElement).disabled).toBe(false))
    fireEvent.click(screen.getByRole('button', { name: r.services.form.submit }))
    expect(screen.getAllByRole('alert').map((a) => a.textContent)).toEqual([r.services.form.errors.required, r.services.form.errors.required])
    expect(screen.getByLabelText(r.services.form.fieldTitle).getAttribute('aria-invalid')).toBe('true')
  })

  it('califica y cierra el reporte resuelto; el botón espera la calificación', async () => {
    setup(<TicketList locale="es" dict={r} />)
    await screen.findByText('Leak under the bathroom sink')
    const close = screen.getByRole('button', { name: 'Cerrar reporte MNT-0001' }) as HTMLButtonElement
    expect(close.disabled).toBe(true)
    fireEvent.click(screen.getByRole('radio', { name: '4 de 5' }))
    expect(close.disabled).toBe(false)
    fireEvent.click(close)
    expect(screen.getByText('Tu calificación: 4 de 5')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Cerrar reporte MNT-0001' })).toBeNull()
  })

  it('reabrir un reporte resuelto lo devuelve a abierto', async () => {
    setup(<TicketList locale="es" dict={r} />)
    await screen.findByText('Leak under the bathroom sink')
    fireEvent.click(screen.getByRole('button', { name: 'Reabrir reporte MNT-0001' }))
    const card = screen.getByRole('heading', { name: 'Leak under the bathroom sink' }).closest('li')!
    expect(within(card).getAllByText(r.services.statuses.open).length).toBeGreaterThan(0)
    expect(within(card).queryByRole('button', { name: /Cerrar reporte/ })).toBeNull()
  })
})

describe('Visitas', () => {
  it('crear un pase muestra su código y un QR con el contenido esperado', async () => {
    setup(
      <>
        <VisitorForm dict={r.visitors} />
        <VisitorPasses locale="es" dict={r} />
      </>,
    )
    await waitFor(() => expect((screen.getByRole('button', { name: r.visitors.form.submit }) as HTMLButtonElement).disabled).toBe(false))
    fireEvent.change(screen.getByLabelText(r.visitors.form.name), { target: { value: 'Laura Pérez' } })
    fireEvent.click(screen.getByRole('button', { name: r.visitors.form.submit }))

    const code = codeFromToken(`${fixed.getTime().toString(36)}0`.toUpperCase())
    expect(screen.getByRole('status').textContent).toBe(`Pase creado para Laura Pérez. Código ${code}.`)
    const card = screen.getByRole('heading', { name: 'Laura Pérez' }).closest('li')!
    expect(within(card).getByText(code)).toBeTruthy()
    expect(within(card).getByText(r.visitors.statuses.active)).toBeTruthy()
    await within(card).findByRole('img', { name: 'Código QR de Laura Pérez' })
    await waitFor(() => expect(toSvg).toHaveBeenCalledWith(`ORVALE|${code}|T-1001|2026-06-15`))
  })

  it('rechaza horarios inválidos y fechas pasadas', async () => {
    setup(<VisitorForm dict={r.visitors} />)
    await waitFor(() => expect((screen.getByRole('button', { name: r.visitors.form.submit }) as HTMLButtonElement).disabled).toBe(false))
    fireEvent.change(screen.getByLabelText(r.visitors.form.name), { target: { value: 'Laura Pérez' } })
    fireEvent.change(screen.getByLabelText(r.visitors.form.from), { target: { value: '10:00' } })
    fireEvent.change(screen.getByLabelText(r.visitors.form.to), { target: { value: '09:45' } })
    fireEvent.click(screen.getByRole('button', { name: r.visitors.form.submit }))
    expect(screen.getByRole('alert').textContent).toBe(r.visitors.form.errors.window)
    fireEvent.change(screen.getByLabelText(r.visitors.form.to), { target: { value: '11:00' } })
    fireEvent.change(screen.getByLabelText(r.visitors.form.date), { target: { value: '2026-06-14' } })
    fireEvent.click(screen.getByRole('button', { name: r.visitors.form.submit }))
    expect(screen.getByRole('alert').textContent).toBe(r.visitors.form.errors.past)
  })

  it('compartir usa la hoja nativa o, si no existe, copia al portapapeles; revocar quita el QR', async () => {
    const writeText = vi.fn(async () => {})
    const share = vi.fn(async () => {})
    setup(
      <>
        <VisitorForm dict={r.visitors} />
        <VisitorPasses locale="es" dict={r} shareDeps={{ writeText }} />
      </>,
    )
    await waitFor(() => expect((screen.getByRole('button', { name: r.visitors.form.submit }) as HTMLButtonElement).disabled).toBe(false))
    fireEvent.change(screen.getByLabelText(r.visitors.form.name), { target: { value: 'Laura Pérez' } })
    fireEvent.click(screen.getByRole('button', { name: r.visitors.form.submit }))

    fireEvent.click(screen.getByRole('button', { name: 'Compartir pase de Laura Pérez' }))
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1))
    expect((writeText.mock.calls[0] as unknown as [string])[0]).toMatch(/Pase de visita para Laura Pérez — unidad T-1001\. 15 de junio, 09:00–10:00\. Código: \d{6}\./)
    await screen.findByText(r.visitors.copied)

    cleanup()
    setup(<VisitorPasses locale="es" dict={r} shareDeps={{ share, writeText }} />, {
      ...emptyState,
      visitors: [{ id: 'vp-1', name: 'Pedro', kind: 'delivery', date: '2026-06-15', fromMinute: 540, toMinute: 600, code: '123456', createdAt: fixed.toISOString() }],
    })
    fireEvent.click(await screen.findByRole('button', { name: 'Compartir pase de Pedro' }))
    await waitFor(() => expect(share).toHaveBeenCalledTimes(1))
    await screen.findByText(r.visitors.shared)

    fireEvent.click(screen.getByRole('button', { name: 'Revocar pase de Pedro' }))
    expect(screen.getByText(r.visitors.statuses.revoked)).toBeTruthy()
    expect(screen.queryByRole('img', { name: /Código QR/ })).toBeNull()
  })
})

describe('Paquetería', () => {
  it('marcar un paquete como recogido baja el contador de la navegación', async () => {
    setup(<PackageList locale="es" dict={r} />)
    await screen.findByRole('heading', { name: r.packages.waitingTitle })
    expect(badge()).toBe('2')
    const waiting = within(screen.getByRole('region', { name: r.packages.waitingTitle }))
    expect(waiting.getAllByRole('listitem')).toHaveLength(2)

    fireEvent.click(screen.getByRole('button', { name: 'Marcar como recogido: Amazon terminado en 4821' }))
    expect(badge()).toBe('1')
    expect(waiting.getAllByRole('listitem')).toHaveLength(1)
    expect(within(screen.getByRole('region', { name: r.packages.pickedTitle })).getAllByRole('listitem')).toHaveLength(4)

    fireEvent.click(screen.getByRole('button', { name: 'Marcar como recogido: DHL terminado en 9057' }))
    expect(badge()).toBeUndefined()
    expect(screen.getByText(r.packages.emptyWaiting)).toBeTruthy()
  })
})

describe('Tarjetas del inicio', () => {
  it('resumen de paquetes, visitas de hoy y reportes abiertos', async () => {
    setup(<ServiceCards locale="es" dict={r} />, {
      ...emptyState,
      visitors: [{ id: 'vp-1', name: 'Pedro', kind: 'delivery', date: '2026-06-15', fromMinute: 540, toMinute: 600, code: '123456', createdAt: fixed.toISOString() }],
    })
    const value = async (title: string) => {
      const link = (await screen.findByText(title)).closest('a')!
      return link.querySelectorAll('span')[1].textContent
    }
    await waitFor(async () => expect(await value(r.home.packagesCard)).toBe('2'))
    expect(await value(r.home.visitorsCard)).toBe('1')
    expect(await value(r.home.ticketsCard)).toBe('1')
  })
})
