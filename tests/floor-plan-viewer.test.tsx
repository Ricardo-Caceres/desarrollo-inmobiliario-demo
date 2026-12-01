// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import FloorPlanViewer from '@/components/FloorPlanViewer'
import es from '@/i18n/dictionaries/es'
import { localContent } from '@/lib/content/local'

// jsdom no tiene WebGL: el visor real se sustituye por un doble controlable.
const behavior = vi.hoisted(() => ({ fail: false }))
vi.mock('@/components/FloorPlan3D', () => ({
  default: ({ label }: { label: string }) => {
    if (behavior.fail) throw new Error('WebGL no disponible')
    return <div role="img" aria-label={label} />
  },
}))

const rooms = localContent.developments[0].unitTypes[0].rooms

afterEach(() => {
  cleanup()
  behavior.fail = false
})

const renderViewer = () =>
  render(
    <FloorPlanViewer rooms={rooms} dict={es}>
      <p>plano 2D</p>
    </FloorPlanViewer>,
  )

describe('FloorPlanViewer', () => {
  it('muestra el plano 2D por defecto y alterna con el modelo 3D', async () => {
    renderViewer()
    expect(screen.getByText('plano 2D')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Ver en 3D' }))
    expect(await screen.findByRole('img', { name: 'Modelo 3D interactivo' })).toBeTruthy()
    expect(screen.queryByText('plano 2D')).toBeNull()
    expect(screen.getByText(es.units.hint3d)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Ver plano' }))
    expect(screen.getByText('plano 2D')).toBeTruthy()
  })

  it('si WebGL falla, avisa en lugar del visor', async () => {
    behavior.fail = true
    vi.spyOn(console, 'error').mockImplementation(() => {})
    renderViewer()
    fireEvent.click(screen.getByRole('button', { name: 'Ver en 3D' }))
    expect((await screen.findByRole('alert')).textContent).toBe(es.units.webglError)
  })
})
