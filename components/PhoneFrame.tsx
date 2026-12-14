'use client'

import { useEffect, useRef, useState } from 'react'

// Pantalla de un teléfono de 375 px de ancho (el mismo ancho que se prueba en e2e) más el bisel.
export const SCREEN = { width: 375, height: 760 }
const BEZEL = 12
const STATUS_BAR = 44
const HOME_BAR = 18
export const FRAME = { width: SCREEN.width + BEZEL * 2, height: SCREEN.height + BEZEL * 2 }
// Capas apiladas detrás del frente: dan el grosor del teléfono cuando está inclinado.
const DEPTH_LAYERS = 10

/** Escala para que el marco quepa en el ancho disponible, sin agrandarlo nunca. */
export function fitScale(available: number, natural: number = FRAME.width): number {
  if (!(available > 0)) return 1
  return Math.min(1, available / natural)
}

export type PhoneNotification = { title: string; body: string }

type Props = {
  src: string
  title: string
  /** Avisos que flotan junto al teléfono en escritorio (decorativos). */
  notifications?: [PhoneNotification, PhoneNotification]
}

// Inclinado en escritorio; se endereza al pasar el puntero o al usarlo (focus-within cubre el iframe).
const TILT =
  'md:[transform:rotateX(12deg)_rotateY(-26deg)_rotateZ(4deg)] md:group-hover:[transform:rotateX(0deg)_rotateY(0deg)_rotateZ(0deg)] md:group-focus-within:[transform:rotateX(0deg)_rotateY(0deg)_rotateZ(0deg)]'
const FADE_ON_USE = 'md:group-hover:opacity-0 md:group-focus-within:opacity-0'

/** Una página real del sitio dentro de un teléfono en 3D, escalado en pantallas angostas. */
export default function PhoneFrame({ src, title, notifications }: Props) {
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
    <div
      ref={box}
      className="group relative flex w-full justify-center overflow-x-clip [perspective:1800px]"
      style={{ height: FRAME.height * scale }}
    >
      {/* Sombra en el piso y halo dorado detrás del teléfono. */}
      <span aria-hidden className="absolute -bottom-6 left-1/2 h-10 w-3/5 -translate-x-1/2 rounded-[50%] bg-black blur-xl" />
      <span aria-hidden className="absolute inset-x-[15%] top-[10%] bottom-[10%] rounded-full bg-accent-strong/20 blur-3xl" />

      <div
        className="relative shrink-0 origin-top [transform-style:preserve-3d]"
        style={{ width: FRAME.width, height: FRAME.height, transform: `scale(${scale})` }}
      >
        <div className={`relative h-full w-full [transform-style:preserve-3d] motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-out ${TILT}`}>
          {Array.from({ length: DEPTH_LAYERS }, (_, i) => (
            <span
              key={i}
              aria-hidden
              className="absolute inset-0 rounded-[3.25rem] bg-neutral-700"
              style={{ transform: `translateZ(${-(i + 1) * 1.6}px)`, filter: `brightness(${1 - i * 0.06})` }}
            />
          ))}
          {/* Botones laterales. */}
          <span aria-hidden className="absolute top-36 -left-[3px] h-8 w-[3px] rounded-l bg-neutral-600" />
          <span aria-hidden className="absolute top-48 -left-[3px] h-14 w-[3px] rounded-l bg-neutral-600" />
          <span aria-hidden className="absolute top-44 -right-[3px] h-20 w-[3px] rounded-r bg-neutral-600" />

          <div
            className="absolute inset-0 rounded-[3.25rem] bg-gradient-to-br from-neutral-500 via-neutral-800 to-neutral-600 p-[3px] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)]"
            style={{ transform: 'translateZ(0.5px)' }}
          >
            <div className="h-full w-full rounded-[3.1rem] bg-black" style={{ padding: BEZEL - 3 }}>
              <div className="relative flex h-full flex-col overflow-hidden rounded-[2.5rem] bg-black">
                <StatusBar />
                <iframe src={src} title={title} loading="lazy" className="block w-full flex-1 bg-black" />
                {/* Franja propia para el indicador de inicio: así no tapa la barra de pestañas de la página. */}
                <span aria-hidden className="flex shrink-0 items-center justify-center bg-black" style={{ height: HOME_BAR }}>
                  <span className="h-1 w-32 rounded-full bg-white/70" />
                </span>
              </div>
            </div>
            {/* Reflejo del cristal: se apaga al usar el teléfono. */}
            <span
              aria-hidden
              className={`pointer-events-none absolute inset-0 rounded-[3.25rem] bg-[linear-gradient(115deg,rgba(255,255,255,0.14)_0%,rgba(255,255,255,0)_38%)] motion-safe:transition-opacity motion-safe:duration-700 ${FADE_ON_USE}`}
            />
          </div>

          {notifications && (
            <>
              <Notification {...notifications[0]} className={`top-28 -left-16 ${FADE_ON_USE}`} depth={90} />
              <Notification {...notifications[1]} className={`bottom-32 -right-14 ${FADE_ON_USE}`} depth={60} />
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function StatusBar() {
  return (
    <div aria-hidden className="relative flex shrink-0 items-center justify-between px-7 text-[0.8rem] font-semibold text-white" style={{ height: STATUS_BAR }}>
      <span>9:41</span>
      <span className="absolute top-2.5 left-1/2 h-7 w-28 -translate-x-1/2 rounded-full bg-neutral-900" />
      <span className="flex items-center gap-1.5">
        <svg viewBox="0 0 18 12" className="h-3 w-4 fill-white">
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5" width="3" height="7" rx="1" />
          <rect x="10" y="2.5" width="3" height="9.5" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>
        <svg viewBox="0 0 16 12" className="h-3 w-4 fill-none stroke-white" strokeWidth="1.8" strokeLinecap="round">
          <path d="M1 4.5a10 10 0 0 1 14 0M3.5 7.2a6.4 6.4 0 0 1 9 0" />
          <circle cx="8" cy="10" r="1" className="fill-white stroke-none" />
        </svg>
        <span className="flex h-3 w-6 items-center rounded-[3px] border border-white/60 p-px">
          <span className="h-full w-4/5 rounded-[1px] bg-white" />
        </span>
      </span>
    </div>
  )
}

type NotificationProps = PhoneNotification & { className: string; depth: number }

/** Tarjeta de notificación que flota delante del teléfono inclinado (solo escritorio). */
function Notification({ title, body, className, depth }: NotificationProps) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute hidden w-56 items-center gap-3 rounded-2xl border border-white/10 bg-neutral-900/85 p-3 shadow-2xl backdrop-blur-md md:flex motion-safe:transition-opacity motion-safe:duration-500 ${className}`}
      style={{ transform: `translateZ(${depth}px)` }}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-strong font-display text-lg text-black">O</span>
      <span className="min-w-0">
        <span className="block text-xs font-semibold text-white">{title}</span>
        <span className="block truncate text-xs text-muted">{body}</span>
      </span>
    </div>
  )
}
