// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import UnitTypeCard from '@/components/UnitTypeCard'
import en from '@/i18n/dictionaries/en'
import es from '@/i18n/dictionaries/es'
import { localContent } from '@/lib/content/local'
import { floorPlanSize, floorPlanSvg } from '@/lib/floor-plan/svg'

const lumarel = localContent.developments[0]
const penthouse = lumarel.unitTypes.find((t) => t.id === 'penthouse')!

afterEach(cleanup)

describe('plano isométrico en UnitTypeCard', () => {
  it('dibuja un SVG con nombre accesible y una leyenda por habitación en es', () => {
    render(<UnitTypeCard locale="es" unitType={penthouse} slug="lumarel-tulum" currency="USD" fromPrice={null} dict={es} />)

    const img = screen.getByRole('img', { name: 'Plano: Penthouse con alberca privada' })
    expect(img.getAttribute('src')).toBe('/floor-plans/lumarel-tulum/penthouse.svg')
    expect(img.getAttribute('loading')).toBe('lazy')
    expect(Number(img.getAttribute('width'))).toBeGreaterThan(0)

    const items = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(items).toHaveLength(penthouse.rooms.length)
    const n = (id: string) => penthouse.rooms.findIndex((r) => r.id === id) + 1
    const texts = items.map((li) => li.textContent)
    expect(texts).toContain(`${n('ensuite')}Baño en suite10 m²`)
    expect(texts).toContain(`${n('pool')}Alberca privada21 m²`)
  })

  it('usa etiquetas en inglés en en', () => {
    render(<UnitTypeCard locale="en" unitType={penthouse} slug="lumarel-tulum" currency="USD" fromPrice={null} dict={en} />)
    expect(screen.getByRole('img', { name: 'Floor plan: Penthouse with Private Pool' })).toBeTruthy()
    expect(screen.getByText('Private pool')).toBeTruthy()
  })
})

describe('floorPlanSvg', () => {
  const svg = floorPlanSvg(penthouse.rooms)

  it('es un SVG autónomo con un piso y un marcador numerado por habitación', () => {
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="')).toBe(true)
    expect(svg).not.toContain('currentColor')
    expect(svg.match(/<circle /g)).toHaveLength(penthouse.rooms.length)
    penthouse.rooms.forEach((_, i) => expect(svg).toContain(`>${i + 1}</text>`))
  })

  it('floorPlanSize coincide con el viewBox', () => {
    const [, , w, h] = svg.match(/viewBox="([^"]+)"/)![1].split(' ').map(Number)
    expect(floorPlanSize(penthouse.rooms)).toEqual({ width: Math.round(w), height: Math.round(h) })
  })
})
