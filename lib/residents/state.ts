import { type Booking, type Notice, type Payment, type PortalState, portalStateSchema, type Ticket, type VisitorPass } from './schema'

export type PortalAction =
  | { type: 'book'; booking: Booking }
  | { type: 'cancel'; bookingId: string }
  | { type: 'markNoticeRead'; noticeId: string }
  | { type: 'markAllNoticesRead'; noticeIds: string[] }
  | { type: 'publishNotice'; notice: Notice }
  | { type: 'deleteNotice'; noticeId: string }
  | { type: 'pay'; payment: Payment }
  | { type: 'saveTicket'; ticket: Ticket }
  | { type: 'addVisitor'; pass: VisitorPass }
  | { type: 'revokeVisitor'; passId: string; at: string }
  | { type: 'pickUpPackage'; packageId: string }
  | { type: 'reset'; state: PortalState }

export const emptyState: PortalState = { version: 1, bookings: [], readNoticeIds: [], notices: [], payments: [], tickets: [], visitors: [], pickedUpPackageIds: [] }

export function portalReducer(state: PortalState, action: PortalAction): PortalState {
  switch (action.type) {
    case 'book':
      return { ...state, bookings: [...state.bookings, action.booking] }
    case 'cancel':
      return { ...state, bookings: state.bookings.filter((b) => b.id !== action.bookingId) }
    case 'markNoticeRead':
      if (state.readNoticeIds.includes(action.noticeId)) return state
      return { ...state, readNoticeIds: [...state.readNoticeIds, action.noticeId] }
    case 'markAllNoticesRead':
      return { ...state, readNoticeIds: [...new Set([...state.readNoticeIds, ...action.noticeIds])] }
    // El autor ya conoce su aviso: nace leído.
    case 'publishNotice':
      return {
        ...state,
        notices: [...state.notices, action.notice],
        readNoticeIds: [...state.readNoticeIds, action.notice.id],
      }
    // Solo se borran los propios: los de ejemplo no están en el estado.
    case 'deleteNotice':
      return {
        ...state,
        notices: state.notices.filter((n) => n.id !== action.noticeId),
        readNoticeIds: state.readNoticeIds.filter((id) => id !== action.noticeId),
      }
    case 'pay':
      return { ...state, payments: [...state.payments, action.payment] }
    // Crea el reporte o reemplaza el existente (incluido uno de ejemplo, que así deja de depender del seed).
    case 'saveTicket':
      return state.tickets.some((t) => t.id === action.ticket.id)
        ? { ...state, tickets: state.tickets.map((t) => (t.id === action.ticket.id ? action.ticket : t)) }
        : { ...state, tickets: [...state.tickets, action.ticket] }
    case 'addVisitor':
      return { ...state, visitors: [...state.visitors, action.pass] }
    case 'revokeVisitor':
      return {
        ...state,
        visitors: state.visitors.map((v) => (v.id === action.passId && !v.revokedAt ? { ...v, revokedAt: action.at } : v)),
      }
    case 'pickUpPackage':
      if (state.pickedUpPackageIds.includes(action.packageId)) return state
      return { ...state, pickedUpPackageIds: [...state.pickedUpPackageIds, action.packageId] }
    case 'reset':
      return action.state
  }
}

/** Valida datos externos (p. ej. localStorage); null si no son un estado válido. */
export function parsePortalState(raw: unknown): PortalState | null {
  const parsed = portalStateSchema.safeParse(raw)
  return parsed.success ? parsed.data : null
}
