'use client'

import { useMemo } from 'react'
import { pendingPackages, resolvePackages, sortPackages } from '@/lib/residents/packages'
import { seedPackages } from '@/lib/residents/packages-data'
import { usePortal } from './PortalProvider'

/** Paquetes (ejemplo + recogidos por el residente) y cuántos esperan; vacío hasta que el portal esté listo. */
export function usePackages() {
  const { state, now, ready } = usePortal()
  return useMemo(() => {
    const packages = ready ? sortPackages(resolvePackages(seedPackages(now()), state.pickedUpPackageIds)) : []
    return { packages, pending: pendingPackages(packages) }
  }, [state.pickedUpPackageIds, now, ready])
}
