import { describe, expect, it } from 'vitest'
import { fill } from '@/lib/i18n/fill'

describe('fill', () => {
  it('sustituye variables, incluso repetidas, y acepta números', () => {
    expect(fill('Hola {name}, {n} h. {name}!', { name: 'Ana', n: 2 })).toBe('Hola Ana, 2 h. Ana!')
  })

  it('deja intactas las claves sin valor y las plantillas sin variables', () => {
    expect(fill('Hola {name}', {})).toBe('Hola {name}')
    expect(fill('Sin variables', { name: 'x' })).toBe('Sin variables')
  })
})
