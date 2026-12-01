// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import PaymentCalculator from '@/components/PaymentCalculator'
import UnitSelector from '@/components/UnitSelector'
import en from '@/i18n/dictionaries/en'
import es from '@/i18n/dictionaries/es'
import { localContent } from '@/lib/content/local'
import { formatPrice } from '@/lib/content/queries'

const lumarel = localContent.developments[0]
const types = lumarel.unitTypes.map((t) => ({ id: t.id, name: t.name.es }))
const available = lumarel.units.filter((u) => u.status === 'available')

afterEach(cleanup)

const rows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1)

describe('UnitSelector', () => {
  const renderSelector = () =>
    render(<UnitSelector locale="es" slug={lumarel.slug} currency="USD" types={types} units={lumarel.units} dict={es} />)

  it('arranca con solo disponibles, ordenadas por precio, con enlace a su ficha', () => {
    renderSelector()
    expect(rows()).toHaveLength(available.length)
    const cheapest = [...available].sort((a, b) => a.price - b.price)[0]
    expect(within(rows()[0]).getByRole('rowheader').textContent).toBe(cheapest.id)
    expect(within(rows()[0]).getByRole('link').getAttribute('href')).toBe(
      `/es/developments/lumarel-tulum/units/${cheapest.id}`,
    )
  })

  it('filtra por prototipo y muestra vendidas al quitar «Solo disponibles»', () => {
    renderSelector()
    fireEvent.click(screen.getByRole('button', { name: 'Penthouse con alberca privada' }))
    const penthouses = available.filter((u) => u.typeId === 'penthouse')
    expect(rows()).toHaveLength(penthouses.length)

    fireEvent.click(screen.getByRole('checkbox', { name: 'Solo disponibles' }))
    expect(rows()).toHaveLength(lumarel.units.filter((u) => u.typeId === 'penthouse').length)
  })

  it('las celdas que no coinciden quedan como cajas vacías, sin enlace ni texto', () => {
    const { container } = renderSelector()
    const sold = lumarel.units.find((u) => u.status === 'sold')!
    expect(screen.queryByTitle(new RegExp(`^${sold.id} ·`))).toBeNull()
    const box = container.querySelector(`[data-unit="${sold.id}"]`)!
    expect(box.getAttribute('aria-hidden')).toBe('true')
    expect(box.textContent).toBe('')
  })
})

describe('PaymentCalculator', () => {
  it('recalcula al cambiar de plan', () => {
    render(<PaymentCalculator locale="en" price={300_000} currency="USD" plans={lumarel.paymentPlans} dict={en} />)
    const money = (n: number) => formatPrice(n, 'USD', 'en')

    // Contado con 8% de descuento.
    expect(screen.getAllByText(money(276_000))).toHaveLength(2) // enganche del 100% y precio final
    expect(screen.queryByText('Monthly payment')).toBeNull()

    fireEvent.click(screen.getByRole('radio', { name: '30 / 40 / 30' }))
    expect(screen.getByText(`${money(6_667)} × 18`)).toBeTruthy()
    expect(screen.getAllByText(money(300_000))).toHaveLength(2) // precio de lista y final
  })
})
