import { describe, expect, it } from 'vitest'
import { localContent } from '@/lib/content/local'
import type { Room } from '@/lib/content/schema'
import { buildScene, FLOOR_THICKNESS, POOL_DEPTH, WALL_THICKNESS } from '@/lib/floor-plan/scene'
import { RAILING_HEIGHT, WALL_HEIGHT, wallRuns } from '@/lib/floor-plan/isometric'

const room = (id: string, kind: Room['kind'], x: number, y: number, w: number, h: number): Room => ({
  id,
  kind,
  label: { en: id, es: id },
  x,
  y,
  w,
  h,
})

// Dos cuartos de 2×2 y una terraza de 4×1 al frente: planta de 4×3.
const rooms = [room('a', 'living', 0, 0, 2, 2), room('b', 'bedroom', 2, 0, 2, 2), room('t', 'terrace', 0, 2, 4, 1)]

describe('buildScene', () => {
  const scene = buildScene(rooms)

  it('centra la planta en el origen: x de la planta → x, y de la planta → z', () => {
    const a = scene.floors.find((f) => f.id === 'a')!
    expect(a.position).toEqual([-1, -FLOOR_THICKNESS / 2, -0.5])
    expect(a.size).toEqual([2, FLOOR_THICKNESS, 2])
    expect(scene.size).toEqual({ width: 4, depth: 3 })
  })

  it('hunde la alberca bajo el nivel del piso', () => {
    const pool = buildScene([room('p', 'pool', 0, 0, 3, 2)]).floors[0]
    expect(pool.position[1]).toBeCloseTo(-POOL_DEPTH / 2)
    expect(pool.size[1]).toBe(POOL_DEPTH)
  })

  it('un muro por tramo único, con la altura de muro o de barandal', () => {
    expect(scene.walls).toHaveLength(wallRuns(rooms).length)
    const back = scene.walls.find((w) => w.kind === 'wall' && w.position[2] === -1.5)!
    expect(back.size).toEqual([4, WALL_HEIGHT, WALL_THICKNESS])
    expect(back.position[1]).toBe(WALL_HEIGHT / 2)
    const side = scene.walls.find((w) => w.kind === 'wall' && w.position[0] === 0)!
    expect(side.size).toEqual([WALL_THICKNESS, WALL_HEIGHT, 2])
    expect(scene.walls.filter((w) => w.kind === 'railing').every((w) => w.size[1] === RAILING_HEIGHT)).toBe(true)
  })

  it('el radio de la cámara abarca la planta completa', () => {
    expect(scene.radius).toBeCloseTo(Math.hypot(4, 3) / 2)
  })

  it('genera una escena para cada prototipo del contenido', () => {
    for (const dev of localContent.developments) {
      for (const type of dev.unitTypes) {
        const s = buildScene(type.rooms)
        expect(s.floors).toHaveLength(type.rooms.length)
        expect(new Set(s.walls.map((w) => w.key)).size).toBe(s.walls.length)
      }
    }
  })
})
