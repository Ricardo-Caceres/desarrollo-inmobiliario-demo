'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { fill } from '@/lib/i18n/fill'
import { useNotices } from './useNotices'

export type PortalNavItem = { id: string; label: string; href: string }

type Props = { label: string; items: PortalNavItem[]; unreadLabel: string }

// El primer elemento (inicio) solo está activo en su ruta exacta; el resto, también en subrutas.
export default function PortalNav({ label, items, unreadLabel }: Props) {
  const pathname = usePathname()
  const { unread } = useNotices()
  const isActive = (item: PortalNavItem, index: number) =>
    index === 0 ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)

  return (
    <nav aria-label={label} className="border-b border-line print:hidden">
      <ul className="mx-auto flex max-w-6xl gap-6 overflow-x-auto px-6">
        {items.map((item, index) => {
          const active = isActive(item, index)
          return (
            <li key={item.id} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`block border-b-2 py-3 text-sm ${active ? 'border-accent text-white' : 'border-transparent text-muted hover:text-white'}`}
              >
                {item.label}
                {item.id === 'notices' && unread > 0 && (
                  <span
                    role="img"
                    aria-label={fill(unreadLabel, { n: unread })}
                    className="ml-2 inline-block min-w-5 bg-accent-strong px-1.5 text-center text-xs font-medium text-black"
                  >
                    {unread}
                  </span>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
