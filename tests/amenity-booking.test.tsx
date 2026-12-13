// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import AmenityBooking from '@/components/residents/AmenityBooking'
import MyBookings from '@/components/residents/MyBookings'
import PortalProvider from '@/components/residents/PortalProvider'
import es from '@/i18n/dictionaries/es'
import { addDays, toDateKey } from '@/lib/residents/dates'
import type { PortalState } from '@/lib/residents/schema'
import { emptyState } from '@/lib/residents/state'
import { memoryStorage } from '@/lib/residents/storage'

afterEach(cleanup)

// Lunes 8 de junio de 2026, 08:00.
const fixed = new Date(2026, 5, 8, 8, 0)
const now = () => fixed
const tomorrow = addDays(toDateKey(fixed), 1)
// Mismo formato que el selector de día.
const dayLabel = (date: Date) =>
  new Intl.DateTimeFormat('es-MX', { weekday: 'short', day: 'numeric', month: 'short' }).format(date)

const fullSpa = (n: number) => ({
  id: `n${n}`,
  amenityId: 'spa',
  residentId: `res-n${n}`,
  date: tomorrow,
  startMinute: 18 * 60,
  slots: 1,
  createdAt: fixed.toISOString(),
})
const stored: PortalState = { ...emptyState, bookings: [fullSpa(1), fullSpa(2)] }

function setup(initial: unknown = stored) {
  return render(
    <PortalProvider storage={memoryStorage(initial)} now={now}>
      <AmenityBooking locale="es" dict={es.residents} />
      <MyBookings locale="es" dict={es.residents} />
    </PortalProvider>,
  )
}

describe('AmenityBooking + MyBookings', () => {
  it('reserva una franja libre, la muestra en Mis reservas y al cancelarla desaparece', async () => {
    setup()
    await screen.findByText(es.residents.bookings.empty)
    fireEvent.click(screen.getByRole('button', { name: 'Alberca climatizada' }))
    fireEvent.click(screen.getByRole('button', { name: dayLabel(new Date(2026, 5, 9)) }))
    fireEvent.click(screen.getByRole('button', { name: /^10:00–11:00/ }))
    fireEvent.click(screen.getByRole('button', { name: es.residents.amenities.confirm }))

    expect((await screen.findByRole('status')).textContent).toContain('Alberca climatizada')
    const list = screen.getByRole('region', { name: es.residents.bookings.title })
    expect(within(list).getByText('Alberca climatizada')).toBeTruthy()
    expect(within(list).getByText('10:00–11:00')).toBeTruthy()

    fireEvent.click(within(list).getByRole('button', { name: es.residents.bookings.cancel }))
    expect(within(list).queryByText('Alberca climatizada')).toBeNull()
    expect(within(list).getByText(es.residents.bookings.empty)).toBeTruthy()
  })

  it('una franja llena está deshabilitada y una libre no', async () => {
    setup()
    await screen.findByText(es.residents.bookings.empty)
    fireEvent.click(screen.getByRole('button', { name: 'Spa' }))
    fireEvent.click(screen.getByRole('button', { name: dayLabel(new Date(2026, 5, 9)) }))
    const full = screen.getByRole('button', { name: /^18:00–19:00/ }) as HTMLButtonElement
    const free = screen.getByRole('button', { name: /^17:00–18:00/ }) as HTMLButtonElement
    expect(full.disabled).toBe(true)
    expect(full.textContent).toContain(es.residents.amenities.slotFull)
    expect(free.disabled).toBe(false)
  })

  it('muestra el error cuando la reserva no es válida', async () => {
    setup({ version: 1, bookings: [] })
    await screen.findByText(es.residents.bookings.empty)
    // El spa pide 4 h de aviso: hoy a las 09:00 (en 1 h) es una franja libre pero no reservable.
    fireEvent.click(screen.getByRole('button', { name: 'Spa' }))
    fireEvent.click(screen.getByRole('button', { name: /^09:00–10:00/ }))
    fireEvent.click(screen.getByRole('button', { name: es.residents.amenities.confirm }))
    expect(await screen.findByRole('alert')).toBeTruthy()
  })
})
