import type { Room } from '@/lib/content/schema'
import { buildIsometricPlan } from './isometric'

// El plano se sirve como archivo SVG estático (<img>): fuera del árbol de React no se hidrata
// ni viaja duplicado en el payload RSC. Por eso el color va fijo y no usa currentColor.

const GOLD = '#e8c26a'

// Opacidad del piso por tipo: lo húmedo y lo exterior se distinguen sin salir de la paleta dorada.
const floorOpacity: Record<Room['kind'], number> = {
  living: 0.1,
  kitchen: 0.16,
  bedroom: 0.06,
  study: 0.06,
  bathroom: 0.24,
  powder: 0.24,
  laundry: 0.16,
  terrace: 0.03,
  pool: 0.34,
}

/** Ancho y alto del dibujo, para reservar el espacio del <img> y evitar saltos de layout. */
export function floorPlanSize(rooms: Room[]): { width: number; height: number } {
  const [, , width, height] = buildIsometricPlan(rooms).viewBox.split(' ').map(Number)
  return { width: Math.round(width), height: Math.round(height) }
}

export function floorPlanSvg(rooms: Room[]): string {
  const plan = buildIsometricPlan(rooms)
  const floors = plan.floors.map(
    (f) =>
      `<polygon points="${f.points}" fill="${GOLD}" fill-opacity="${floorOpacity[f.kind]}" stroke="${GOLD}" stroke-opacity="0.35" stroke-width="0.75"${f.kind === 'terrace' ? ' stroke-dasharray="3 3"' : ''}/>`,
  )
  const walls = plan.walls.map((w) => {
    const wall = w.kind === 'wall'
    return (
      `<polygon points="${w.points}" fill="${GOLD}" fill-opacity="${wall ? 0.14 : 0.04}"/>` +
      `<polyline points="${w.top}" fill="none" stroke="${GOLD}" stroke-width="${wall ? 1.5 : 1}" stroke-opacity="${wall ? 0.9 : 0.5}"/>`
    )
  })
  // Los números siguen el orden de `rooms`, igual que la leyenda HTML.
  const number = new Map(rooms.map((r, i) => [r.id, i + 1]))
  const markers = plan.floors.map(
    (f) =>
      `<g transform="translate(${f.marker[0]} ${f.marker[1]})"><circle r="11" fill="#000" stroke="${GOLD}"/>` +
      `<text text-anchor="middle" dominant-baseline="central" font-size="12" font-family="Inter, system-ui, sans-serif" fill="${GOLD}">${number.get(f.id)}</text></g>`,
  )
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${plan.viewBox}">` +
    `<g stroke-linejoin="round">${floors.join('')}${walls.join('')}</g>${markers.join('')}</svg>`
  )
}
