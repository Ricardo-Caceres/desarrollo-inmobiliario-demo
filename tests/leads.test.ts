import { describe, expect, it, vi } from 'vitest'
import { localContent } from '@/lib/content/local'
import { createLocalRepository } from '@/lib/content/local-repository'
import { handleLead, type LeadSink } from '@/lib/leads/handle'
import { whatsappMessage } from '@/lib/leads/whatsapp'

const lumarel = localContent.developments[0]
const unitId = lumarel.units[0].id

const valid = {
  name: 'Ana Pérez',
  email: 'ana@example.com',
  phone: '+52 998 123 4567',
  message: 'Me interesa visitar el showroom.',
  development: lumarel.slug,
  unitId,
  locale: 'es',
  consent: true,
  website: '',
}

function setup() {
  const sink: LeadSink = { save: vi.fn(async () => {}) }
  return { sink, run: (body: unknown) => handleLead(body, { repository: createLocalRepository(), sink }) }
}

describe('handleLead', () => {
  it('acepta un lead válido y lo entrega al sink normalizado', async () => {
    const { sink, run } = setup()
    const res = await run({ ...valid, email: '  ANA@Example.com ' })
    expect(res).toEqual({ status: 201, body: { ok: true } })
    expect(sink.save).toHaveBeenCalledWith(expect.objectContaining({ email: 'ana@example.com', unitId }))
    expect(sink.save).toHaveBeenCalledWith(expect.not.objectContaining({ website: expect.anything() }))
  })

  it('teléfono, mensaje y unidad son opcionales', async () => {
    const { run } = setup()
    const minimal: Partial<typeof valid> = { ...valid }
    delete minimal.phone
    delete minimal.message
    delete minimal.unitId
    expect((await run(minimal)).status).toBe(201)
  })

  it('devuelve 422 con un código por campo inválido', async () => {
    const { sink, run } = setup()
    const res = await run({ ...valid, name: ' ', email: 'no-es-correo', phone: 'abc', consent: false })
    expect(res.status).toBe(422)
    expect(res.body).toEqual({
      ok: false,
      errors: { name: 'required', email: 'invalid', phone: 'invalid', consent: 'required' },
    })
    expect(sink.save).not.toHaveBeenCalled()
  })

  it('marca como tooLong un mensaje de más de 1000 caracteres', async () => {
    const { run } = setup()
    expect((await run({ ...valid, message: 'a'.repeat(1001) })).body).toEqual({ ok: false, errors: { message: 'tooLong' } })
  })

  it('rechaza un desarrollo inexistente o una unidad de otro desarrollo', async () => {
    const { run } = setup()
    expect((await run({ ...valid, development: 'no-existe' })).body).toEqual({ ok: false, errors: { development: 'invalid' } })
    const otherUnit = localContent.developments[1].units[0].id
    expect((await run({ ...valid, unitId: otherUnit })).body).toEqual({ ok: false, errors: { unitId: 'invalid' } })
  })

  it('el honeypot lleno responde como éxito sin guardar nada', async () => {
    const { sink, run } = setup()
    expect(await run({ ...valid, website: 'http://spam.example' })).toEqual({ status: 201, body: { ok: true } })
    expect(sink.save).not.toHaveBeenCalled()
  })

  it('un cuerpo que no es objeto da 400', async () => {
    const { run } = setup()
    expect((await run('hola')).status).toBe(400)
    expect((await run(null)).status).toBe(400)
  })
})

describe('whatsappMessage', () => {
  it('menciona el desarrollo y la unidad en el idioma pedido', () => {
    expect(whatsappMessage({ development: 'Lumarel Tulum', unitId: 'A-101', locale: 'es' })).toBe(
      'Hola, me interesa la unidad A-101 de Lumarel Tulum. ¿Me pueden dar más información?',
    )
    expect(whatsappMessage({ development: 'Obsidia Polanco', locale: 'en' })).toBe(
      "Hi, I'm interested in Obsidia Polanco. Could you send me more information?",
    )
  })
})
