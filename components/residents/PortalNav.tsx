'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export type PortalNavItem = { id: string; label: string; href: string }

type Props = { label: string; items: PortalNavItem[] }

// El primer elemento (inicio) solo está activo en su ruta exacta; el resto, también en subrutas.
export default function PortalNav({ label, items }: Props) {
  const pathname = usePathname()
  const isActive = (item: PortalNavItem, index: number) =>
    index === 0 ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)

  return (
    <nav aria-label={label} className="border-b border-line">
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
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
