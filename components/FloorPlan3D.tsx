'use client'

import { Canvas, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { BoxGeometry, EdgesGeometry } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { Room } from '@/lib/content/schema'
import { buildScene, type SceneBox } from '@/lib/floor-plan/scene'

// Se carga bajo demanda (next/dynamic) desde FloorPlanViewer: three.js no pesa en la carga inicial.

const GOLD = '#e8c26a'
const WATER = '#5fb3c4'

const floorOpacity: Record<Room['kind'], number> = {
  living: 0.22,
  kitchen: 0.3,
  bedroom: 0.16,
  study: 0.16,
  bathroom: 0.4,
  powder: 0.4,
  laundry: 0.3,
  terrace: 0.08,
  pool: 0.55,
}

/** Órbita con el ratón o el dedo; dibuja solo al mover la cámara (frameloop="demand"). */
function Orbit({ radius }: { radius: number }) {
  const { camera, gl, invalidate } = useThree()
  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement)
    controls.enableDamping = false
    controls.maxPolarAngle = Math.PI / 2.1 // no pasar por debajo del piso
    controls.minDistance = radius * 0.8
    controls.maxDistance = radius * 5
    const redraw = () => invalidate()
    controls.addEventListener('change', redraw)
    return () => {
      controls.removeEventListener('change', redraw)
      controls.dispose()
    }
  }, [camera, gl, invalidate, radius])
  return null
}

function Block({ box, color, opacity, edges }: { box: SceneBox; color: string; opacity: number; edges: number }) {
  const geometry = useMemo(() => new BoxGeometry(...box.size), [box.size])
  const outline = useMemo(() => new EdgesGeometry(geometry), [geometry])
  useEffect(
    () => () => {
      geometry.dispose()
      outline.dispose()
    },
    [geometry, outline],
  )
  return (
    <group position={box.position}>
      <mesh geometry={geometry}>
        <meshStandardMaterial color={color} transparent opacity={opacity} depthWrite={false} />
      </mesh>
      <lineSegments geometry={outline}>
        <lineBasicMaterial color={color} transparent opacity={edges} />
      </lineSegments>
    </group>
  )
}

type Props = { rooms: Room[]; label: string }

export default function FloorPlan3D({ rooms, label }: Props) {
  const scene = useMemo(() => buildScene(rooms), [rooms])
  const r = scene.radius

  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ position: [r * 1.1, r * 1.3, r * 1.6], fov: 40, near: 0.1, far: r * 20 }}
      aria-label={label}
      role="img"
      className="!h-full !w-full touch-none"
    >
      <color attach="background" args={['#000000']} />
      <ambientLight intensity={0.9} />
      <directionalLight position={[r, r * 2, r]} intensity={1.2} />
      <Orbit radius={r} />
      {scene.floors.map((f) => (
        <Block key={f.key} box={f} color={f.kind === 'pool' ? WATER : GOLD} opacity={floorOpacity[f.kind]} edges={0.35} />
      ))}
      {scene.walls.map((w) => (
        <Block key={w.key} box={w} color={GOLD} opacity={w.kind === 'wall' ? 0.28 : 0.12} edges={w.kind === 'wall' ? 0.9 : 0.5} />
      ))}
    </Canvas>
  )
}
