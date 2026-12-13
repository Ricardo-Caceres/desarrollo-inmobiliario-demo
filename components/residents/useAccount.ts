'use client'

import { useMemo } from 'react'
import { seedCharges, seedPayments } from '@/lib/residents/account-data'
import { accountSummary, lateFeeCharges } from '@/lib/residents/account'
import { usePortal } from './PortalProvider'

/** Cargos y pagos (ejemplo + propios) con su resumen; vacío hasta que el portal esté listo. */
export function useAccount() {
  const { state, now, ready } = usePortal()
  return useMemo(() => {
    const current = now()
    const charges = ready ? seedCharges(current) : []
    const payments = ready ? [...seedPayments(current), ...state.payments] : []
    return {
      current,
      charges,
      payments,
      lateFees: lateFeeCharges(charges, payments, current),
      summary: accountSummary(charges, payments, current),
    }
  }, [state.payments, now, ready])
}
