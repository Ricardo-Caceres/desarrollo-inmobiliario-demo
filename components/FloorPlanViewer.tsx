'use client'

import { Component, lazy, type ReactNode, Suspense, useState } from 'react'
import type { Dictionary } from '@/i18n/dictionaries/en'
import type { Room } from '@/lib/content/schema'

type Props = {
  rooms: Room[]
  /** El plano 2D (FloorPlan, renderizado en el servidor): vista por defecto y versión accesible. */
  children: ReactNode
  dict: Pick<Dictionary, 'units'>
}

// three.js y react-three-fiber se descargan solo al pulsar «Ver en 3D» (el modo 3D nunca se renderiza en el servidor).
const FloorPlan3D = lazy(() => import('./FloorPlan3D'))

function Status({ kind, text }: { kind: 'loading' | 'error'; text: string }) {
  return (
    <p role={kind === 'error' ? 'alert' : 'status'} className="flex h-full items-center justify-center p-6 text-center text-sm text-muted">
      {text}
    </p>
  )
}

/** Si WebGL no está disponible, Canvas lanza: se muestra un aviso en lugar del visor. */
class WebGLBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

export default function FloorPlanViewer({ rooms, children, dict }: Props) {
  const u = dict.units
  const [mode, setMode] = useState<'2d' | '3d'>('2d')

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        onClick={() => setMode((m) => (m === '2d' ? '3d' : '2d'))}
        className="self-end border border-line px-4 py-2 text-sm text-accent transition-colors hover:border-accent"
      >
        {mode === '2d' ? u.view3d : u.view2d}
      </button>
      {mode === '2d' ? (
        children
      ) : (
        <figure className="flex flex-col gap-3">
          <div className="aspect-[4/3] w-full border border-line bg-black">
            <WebGLBoundary fallback={<Status kind="error" text={u.webglError} />}>
              <Suspense fallback={<Status kind="loading" text={u.loading3d} />}>
                <FloorPlan3D rooms={rooms} label={u.model3d} />
              </Suspense>
            </WebGLBoundary>
          </div>
          <figcaption className="text-xs text-muted">{u.hint3d}</figcaption>
        </figure>
      )}
    </div>
  )
}
