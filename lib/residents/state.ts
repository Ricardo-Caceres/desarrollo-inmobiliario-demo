import { type Booking, type PortalState, portalStateSchema } from './schema'

export type PortalAction =
  | { type: 'book'; booking: Booking }
  | { type: 'cancel'; bookingId: string }
  | { type: 'reset'; state: PortalState }

export const emptyState: PortalState = { version: 1, bookings: [] }

export function portalReducer(state: PortalState, action: PortalAction): PortalState {
  switch (action.type) {
    case 'book':
      return { ...state, bookings: [...state.bookings, action.booking] }
    case 'cancel':
      return { ...state, bookings: state.bookings.filter((b) => b.id !== action.bookingId) }
    case 'reset':
      return action.state
  }
}

/** Valida datos externos (p. ej. localStorage); null si no son un estado válido. */
export function parsePortalState(raw: unknown): PortalState | null {
  const parsed = portalStateSchema.safeParse(raw)
  return parsed.success ? parsed.data : null
}
