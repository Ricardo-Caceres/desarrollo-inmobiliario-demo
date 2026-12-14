'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { fill } from '@/lib/i18n/fill'
import { useNotices } from './useNotices'
import { usePackages } from './usePackages'

export type PortalNavItem = { id: string; label: string; href: string }

type Props = { label: string; items: PortalNavItem[]; unreadLabel: string; pendingLabel?: string }

// El primer elemento (inicio) solo está activo en su ruta exacta; el resto, también en subrutas.
export function isActiveItem(item: PortalNavItem, index: number, pathname: string): boolean {
  return index === 0 ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)
}

/** Navegación del portal en pantallas medianas y grandes; en móvil la sustituye PortalTabBar. */
export default function PortalNav({ label, items, unreadLabel, pendingLabel }: Props) {
  const pathname = usePathname()
  const { unread } = useNotices()
  const { pending } = usePackages()
  const activeRef = useRef<HTMLAnchorElement>(null)
  // En pantallas angostas la barra se desplaza: la sección activa debe quedar a la vista.
  useEffect(() => {
    activeRef.current?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, [pathname])
  const isActive = (item: PortalNavItem, index: number) => isActiveItem(item, index, pathname)

  return (
    <nav aria-label={label} className="hidden border-b border-line md:block print:hidden">
      <ul className="mx-auto flex max-w-6xl gap-6 overflow-x-auto px-6 [scrollbar-width:thin]">
        {items.map((item, index) => {
          const active = isActive(item, index)
          return (
            <li key={item.id} className="shrink-0">
              <Link
                ref={active ? activeRef : undefined}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`block whitespace-nowrap border-b-2 py-3 text-sm ${active ? 'border-accent text-white' : 'border-transparent text-muted hover:text-white'}`}
              >
                {item.label}
                {item.id === 'notices' && <Badge count={unread} label={unreadLabel} />}
                {item.id === 'packages' && pendingLabel && <Badge count={pending} label={pendingLabel} />}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export function Badge({ count, label, compact = false }: { count: number; label: string; compact?: boolean }) {
  if (count <= 0) return null
  return (
    <span
      role="img"
      aria-label={fill(label, { n: count })}
      className={`inline-block bg-accent-strong text-center font-medium text-black ${compact ? 'min-w-4 rounded-full px-1 text-[0.6rem] leading-4' : 'ml-2 min-w-5 px-1.5 text-xs'}`}
    >
      {count}
    </span>
  )
}
