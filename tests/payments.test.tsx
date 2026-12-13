// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PaymentsView from '@/components/residents/PaymentsView'
import PortalProvider from '@/components/residents/PortalProvider'
import es from '@/i18n/dictionaries/es'
import { memoryStorage } from '@/lib/residents/storage'
import { emptyState } from '@/lib/residents/state'

vi.mock('next/navigation', () => ({ usePathname: () => '/es/residents/payments' }))

afterEach(cleanup)

const fixed = new Date(2026, 5, 15, 9, 30)
const p = es.residents.payments

function setup() {
  return render(
    <PortalProvider storage={memoryStorage(emptyState)} now={() => fixed}>
      <PaymentsView locale="es" dict={es.residents} />
    </PortalProvider>,
  )
}

const summaryValue = (label: string) => within(screen.getByRole('region', { name: p.summary.title })).getByText(label).closest('div')?.querySelector('dd')?.textContent ?? ''
// Intl usa espacio duro en algunos formatos: se normaliza para comparar.
const norm = (text: string) => text.replace(/\s/g, ' ')

describe('Pagos', () => {
  it('pagar el cargo vencido con tarjeta simulada baja el saldo y genera recibo e historial', async () => {
    setup()
    await screen.findByText(p.summary.title)
    expect(norm(summaryValue(p.summary.overdue))).toBe('$7,750.00')
    expect(norm(summaryValue(p.summary.balance))).toBe('$27,500.00')

    const pay = screen.getByRole('button', { name: p.charges.payCta }) as HTMLButtonElement
    expect(pay.disabled).toBe(true)
    fireEvent.click(screen.getByRole('checkbox', { name: /Cuota de mantenimiento · mayo de 2026/ }))
    fireEvent.click(screen.getByRole('checkbox', { name: /Fondo de reserva · mayo de 2026/ }))
    expect(norm(screen.getByText(/\$7,750\.00/, { selector: 'p span' }).textContent ?? '')).toBe('$7,750.00')
    fireEvent.click(pay)

    expect(screen.queryByLabelText(/número de tarjeta/i)).toBeNull()
    expect(screen.getByText(p.pay.cardNote)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: p.pay.cardCta }))

    const status = screen.getByRole('status')
    expect(status.textContent).toContain('Pago registrado (simulado)')
    expect(norm(summaryValue(p.summary.overdue))).toBe('$0.00')
    expect(norm(summaryValue(p.summary.balance))).toBe('$19,750.00')

    const receipt = screen.getByRole('article')
    expect(within(receipt).getByText('Daniela Ortiz')).toBeTruthy()
    expect(within(receipt).getByText('T-1001')).toBeTruthy()
    expect(within(receipt).getByText(/Cuota de mantenimiento · mayo de 2026/)).toBeTruthy()
    expect(within(receipt).getByRole('button', { name: p.receipt.print })).toBeTruthy()

    const history = screen.getByRole('region', { name: p.history.title })
    expect(within(history).getAllByRole('listitem').length).toBe(6)
    expect(within(history).getByText(`REC-2026-${fixed.getTime().toString(36).toUpperCase()}`)).toBeTruthy()
  })

  it('SPEI muestra CLABE y referencia ficticias y registra el pago', async () => {
    setup()
    await screen.findByText(p.summary.title)
    fireEvent.click(screen.getByRole('checkbox', { name: /Cuota extraordinaria|Impermeabilización/ }))
    fireEvent.click(screen.getByRole('button', { name: p.charges.payCta }))
    fireEvent.click(screen.getByRole('radio', { name: p.pay.methods.spei }))
    expect(screen.getByText('000000000000000000')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: p.pay.speiCta }))
    expect(screen.getByRole('status').textContent).toContain('$12,000.00')
  })
})
