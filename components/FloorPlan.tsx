import type { Locale } from '@/i18n/config'
import { formatNumber, localize } from '@/lib/content/queries'
import type { Room } from '@/lib/content/schema'
import { floorPlanSize } from '@/lib/floor-plan/svg'

type Props = {
  locale: Locale
  rooms: Room[]
  /** URL del SVG estático (ver floorPlanSrc). */
  src: string
  /** Texto alternativo del dibujo, p. ej. «Plano: Estudio». */
  title: string
  sqm: string
  /** true si el plano está en el primer pantallazo (no se difiere su carga). */
  eager?: boolean
}

// El dibujo es un <img> de un SVG estático; la leyenda numerada queda en HTML para lectores de pantalla.
export default function FloorPlan({ locale, rooms, src, title, sqm, eager = false }: Props) {
  const { width, height } = floorPlanSize(rooms)
  const number = new Map(rooms.map((r, i) => [r.id, i + 1]))

  return (
    <figure data-slot="floor-plan" className="flex flex-col gap-4">
      <div className="border border-line bg-black px-2 py-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- SVG estático; next/image no aporta nada aquí */}
        <img src={src} alt={title} width={width} height={height} loading={eager ? 'eager' : 'lazy'} decoding="async" className="h-auto w-full" />
      </div>
      <figcaption>
        <ol className="flex flex-col gap-1.5 text-xs text-muted">
          {rooms.map((r) => (
            <li key={r.id} className="flex items-baseline gap-2">
              <span className="w-4 shrink-0 text-right text-accent tabular-nums">{number.get(r.id)}</span>
              <span className="flex-1">{localize(r.label, locale)}</span>
              <span className="tabular-nums">
                {formatNumber(r.w * r.h, locale)} {sqm}
              </span>
            </li>
          ))}
        </ol>
      </figcaption>
    </figure>
  )
}
