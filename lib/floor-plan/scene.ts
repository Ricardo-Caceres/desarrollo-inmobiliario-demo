import type { Room } from '@/lib/content/schema'
import { RAILING_HEIGHT, WALL_HEIGHT, wallRuns } from './isometric'

// Geometría del visor 3D, sin three.js: cajas (centro y tamaño, en metros) que el componente dibuja.
// Ejes: x de la planta → x, y de la planta → z, la altura → y. La planta queda centrada en el origen.

export const FLOOR_THICKNESS = 0.08
export const POOL_DEPTH = 0.6
export const WALL_THICKNESS = 0.12

type Vec3 = [number, number, number]
export type SceneBox = { key: string; position: Vec3; size: Vec3 }
export type SceneFloor = SceneBox & { id: string; kind: Room['kind'] }
export type SceneWall = SceneBox & { kind: 'wall' | 'railing' }
export type Scene = {
  floors: SceneFloor[]
  walls: SceneWall[]
  size: { width: number; depth: number }
  /** Radio que abarca la planta, para encuadrar la cámara. */
  radius: number
}

export function buildScene(rooms: Room[]): Scene {
  const width = Math.max(...rooms.map((r) => r.x + r.w))
  const depth = Math.max(...rooms.map((r) => r.y + r.h))
  const cx = (x: number) => x - width / 2
  const cz = (y: number) => y - depth / 2

  const floors: SceneFloor[] = rooms.map((r) => {
    const height = r.kind === 'pool' ? POOL_DEPTH : FLOOR_THICKNESS
    return {
      key: r.id,
      id: r.id,
      kind: r.kind,
      position: [cx(r.x + r.w / 2), -height / 2, cz(r.y + r.h / 2)],
      size: [r.w, height, r.h],
    }
  })

  const walls: SceneWall[] = wallRuns(rooms).map((run) => {
    const height = run.enclosed ? WALL_HEIGHT : RAILING_HEIGHT
    const length = run.to - run.from
    const mid = (run.from + run.to) / 2
    return {
      key: `${run.horizontal ? 'h' : 'v'}:${run.fixed}:${run.from}`,
      kind: run.enclosed ? 'wall' : 'railing',
      position: run.horizontal ? [cx(mid), height / 2, cz(run.fixed)] : [cx(run.fixed), height / 2, cz(mid)],
      size: run.horizontal ? [length, height, WALL_THICKNESS] : [WALL_THICKNESS, height, length],
    }
  })

  return { floors, walls, size: { width, depth }, radius: Math.hypot(width, depth) / 2 }
}
