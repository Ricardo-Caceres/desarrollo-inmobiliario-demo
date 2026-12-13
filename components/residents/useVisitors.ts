'use client'

import { useMemo } from 'react'
import { sortPasses, visitsToday } from '@/lib/residents/visitors'
import { usePortal } from './PortalProvider'

/** Pases del residente ordenados y cuántas visitas quedan hoy; vacío hasta que el portal esté listo. */
export function useVisitors() {
  const { state, now, ready } = usePortal()
  return useMemo(() => {
    const current = now()
    const passes = ready ? sortPasses(state.visitors, current) : []
    return { passes, today: visitsToday(passes, current), current }
  }, [state.visitors, now, ready])
}
