'use client'

import { useEffect, useRef, useState } from 'react'

// Pantalla de un teléfono de 375 px de ancho (el mismo ancho que se prueba en e2e) más el bisel.
export const SCREEN = { width: 375, height: 760 }
const BEZEL = 12
const STATUS_BAR = 40
export const FRAME = { width: SCREEN.width + BEZEL * 2, height: SCREEN.height + BEZEL * 2 }

/** Escala para que el marco quepa en el ancho disponible, sin agrandarlo nunca. */
export function fitScale(available: number, natural: number = FRAME.width): number {
  if (!(available > 0)) return 1
  return Math.min(1, available / natural)
}

type Props = { src: string; title: string }

/** Una página real del sitio dentro de un marco de celular, escalada en pantallas angostas. */
export default function PhoneFrame({ src, title }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const el = box.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setScale(fitScale(entry.contentRect.width)))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={box} className="mx-auto w-full max-w-[399px] overflow-hidden" style={{ height: FRAME.height * scale }}>
      <div
        className="relative origin-top-left rounded-[3rem] border border-line bg-neutral-900 shadow-[0_0_80px_-20px_rgba(232,194,106,0.35)]"
        style={{ width: FRAME.width, height: FRAME.height, padding: BEZEL, transform: `scale(${scale})` }}
      >
        <div className="flex flex-col overflow-hidden rounded-[2.25rem] bg-black" style={{ width: SCREEN.width, height: SCREEN.height }}>
          {/* Barra de estado propia: así la isla no tapa el contenido de la página. */}
          <div aria-hidden className="flex shrink-0 items-center justify-center" style={{ height: STATUS_BAR }}>
            <span className="h-6 w-24 rounded-full bg-neutral-900" />
          </div>
          <iframe src={src} title={title} loading="lazy" className="block w-full flex-1 bg-black" />
        </div>
      </div>
    </div>
  )
}
