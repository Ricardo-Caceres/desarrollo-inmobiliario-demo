'use client'

import {
  createContext,
  type Dispatch,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from 'react'
import { DEMO_RESIDENT, seedState } from '@/lib/residents/data'
import type { PortalState, Resident } from '@/lib/residents/schema'
import { emptyState, type PortalAction, parsePortalState, portalReducer } from '@/lib/residents/state'
import { browserStorage, type PortalStorage } from '@/lib/residents/storage'

type PortalContextValue = {
  state: PortalState
  dispatch: Dispatch<PortalAction>
  now: () => Date
  /** false hasta montar en el cliente: antes no hay datos para evitar desajustes de hidratación. */
  ready: boolean
  resident: Resident
  resetDemo: () => void
}

// El primer 'reset' (la carga tras montar) marca el portal como listo.
type Internal = { ready: boolean; state: PortalState }

function internalReducer(current: Internal, action: PortalAction): Internal {
  return { ready: current.ready || action.type === 'reset', state: portalReducer(current.state, action) }
}

const PortalContext = createContext<PortalContextValue | null>(null)

const defaultStorage = browserStorage()
const defaultNow = () => new Date()

type Props = { children: ReactNode; storage?: PortalStorage; now?: () => Date }

export default function PortalProvider({ children, storage = defaultStorage, now = defaultNow }: Props) {
  const [{ state, ready }, dispatch] = useReducer(internalReducer, { ready: false, state: emptyState })
  // Las props se leen por ref: que cambien de identidad en un render no debe recargar el estado.
  const nowRef = useRef(now)
  const storageRef = useRef(storage)

  // Carga tras montar: lo guardado si es válido; si no, el estado de ejemplo.
  useEffect(() => {
    dispatch({ type: 'reset', state: parsePortalState(storageRef.current.load()) ?? seedState(nowRef.current()) })
  }, [])

  useEffect(() => {
    if (ready) storageRef.current.save(state)
  }, [ready, state])

  const getNow = useCallback(() => nowRef.current(), [])
  const resetDemo = useCallback(() => dispatch({ type: 'reset', state: seedState(nowRef.current()) }), [])
  const value = useMemo(
    () => ({ state, dispatch, now: getNow, ready, resident: DEMO_RESIDENT, resetDemo }),
    [state, getNow, ready, resetDemo],
  )
  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>
}

export function usePortal(): PortalContextValue {
  const value = useContext(PortalContext)
  if (!value) throw new Error('usePortal debe usarse dentro de PortalProvider')
  return value
}
