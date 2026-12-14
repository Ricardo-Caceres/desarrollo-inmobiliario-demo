// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PhoneFrame, { FRAME, fitScale } from '@/components/PhoneFrame'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('fitScale', () => {
  it('no agranda el marco cuando sobra espacio', () => {
    expect(fitScale(1200)).toBe(1)
    expect(fitScale(FRAME.width)).toBe(1)
  })

  it('lo reduce para que quepa en pantallas angostas', () => {
    expect(fitScale(FRAME.width / 2)).toBe(0.5)
  })

  it('con un ancho todavía sin medir deja la escala en 1', () => {
    expect(fitScale(0)).toBe(1)
    expect(fitScale(Number.NaN)).toBe(1)
  })
})

describe('PhoneFrame', () => {
  it('muestra la página en un iframe con título y se escala al ancho medido', () => {
    let notify: ResizeObserverCallback = () => {}
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: ResizeObserverCallback) {
          notify = cb
        }
        observe() {}
        disconnect() {}
      },
    )
    const { container } = render(<PhoneFrame src="/es/residents" title="Portal en un celular" />)
    const frame = screen.getByTitle('Portal en un celular')
    expect(frame.getAttribute('src')).toBe('/es/residents')

    const box = container.firstElementChild as HTMLElement
    expect(box.style.height).toBe(`${FRAME.height}px`)
    act(() => notify([{ contentRect: { width: FRAME.width / 2 } } as ResizeObserverEntry], {} as ResizeObserver))
    expect(box.style.height).toBe(`${FRAME.height / 2}px`)
  })
})
