'use client'

import { useEffect, useMemo } from 'react'
import { allTickets, openTicketCount, simulateProgress } from '@/lib/residents/tickets'
import { seedTickets } from '@/lib/residents/tickets-data'
import { usePortal } from './PortalProvider'

/** Cada cuánto se revisa si algún reporte debe avanzar (la simulación avanza por minutos). */
const TICK_MS = 15_000

/** Reportes (ejemplo + propios) y los abiertos; además hace avanzar los simulados con el tiempo. */
export function useTickets() {
  const { state, dispatch, now, ready } = usePortal()

  useEffect(() => {
    if (!ready) return
    const advance = () => {
      for (const ticket of state.tickets) {
        const next = simulateProgress(ticket, now())
        if (next !== ticket) dispatch({ type: 'saveTicket', ticket: next })
      }
    }
    advance()
    const timer = setInterval(advance, TICK_MS)
    return () => clearInterval(timer)
  }, [ready, state.tickets, now, dispatch])

  return useMemo(() => {
    const tickets = ready ? allTickets(seedTickets(now()), state.tickets) : []
    return { tickets, open: openTicketCount(tickets) }
  }, [state.tickets, now, ready])
}
