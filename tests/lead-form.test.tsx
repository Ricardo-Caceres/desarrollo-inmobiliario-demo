// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import LeadForm from '@/components/LeadForm'
import WhatsAppDemo from '@/components/WhatsAppDemo'
import es from '@/i18n/dictionaries/es'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function stubFetch(status: number, body: unknown) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const renderForm = () => render(<LeadForm locale="es" development="lumarel-tulum" unitId="A-101" dict={es} />)

describe('LeadForm', () => {
  it('envía desarrollo, unidad, idioma y consentimiento; muestra el aviso de demo', async () => {
    const fetchMock = stubFetch(201, { ok: true })
    renderForm()
    fireEvent.change(screen.getByLabelText('Nombre completo'), { target: { value: 'Ana' } })
    fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: 'ana@example.com' } })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }))

    expect(await screen.findByRole('status')).toBeTruthy()
    expect(screen.getByText(es.lead.successBody)).toBeTruthy()
    const sent = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)
    expect(sent).toMatchObject({ development: 'lumarel-tulum', unitId: 'A-101', locale: 'es', consent: true, website: '' })
  })

  it('muestra los errores del servidor traducidos junto a cada campo', async () => {
    stubFetch(422, { ok: false, errors: { email: 'invalid', consent: 'required' } })
    renderForm()
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }))

    await waitFor(() => expect(screen.getByLabelText('Correo electrónico').getAttribute('aria-invalid')).toBe('true'))
    expect(screen.getByText('Revisa este campo.')).toBeTruthy()
    expect(screen.getByText('Este campo es obligatorio.')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('un fallo de red muestra un error general', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('offline'))))
    renderForm()
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }))
    expect((await screen.findByRole('alert')).textContent).toBe(es.lead.failed)
  })
})

describe('WhatsAppDemo', () => {
  it('muestra y oculta la vista previa del mensaje', () => {
    render(<WhatsAppDemo message="Hola" dict={es} />)
    const button = screen.getByRole('button', { name: 'Escribir por WhatsApp' })
    expect(screen.getByText('Hola').closest('[hidden]')).toBeTruthy()
    fireEvent.click(button)
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('Hola').closest('[hidden]')).toBeNull()
  })
})
