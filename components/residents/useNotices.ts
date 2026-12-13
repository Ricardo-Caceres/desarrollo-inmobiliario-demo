'use client'

import { useMemo } from 'react'
import { seedNotices } from '@/lib/residents/notices-data'
import { allNotices, unreadCount } from '@/lib/residents/notices'
import { usePortal } from './PortalProvider'

/** Avisos ordenados (ejemplo + propios) y no leídos; vacío hasta que el portal esté listo. */
export function useNotices() {
  const { state, now, ready } = usePortal()
  return useMemo(() => {
    const current = now()
    const notices = ready ? allNotices(seedNotices(current), state.notices, current) : []
    return { notices, unread: unreadCount(notices, state.readNoticeIds), readIds: state.readNoticeIds, current }
  }, [state.notices, state.readNoticeIds, now, ready])
}
