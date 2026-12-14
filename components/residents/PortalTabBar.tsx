'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { TAB_BAR_SECTIONS, type PortalSectionId } from '@/lib/residents/sections'
import { Badge, isActiveItem, type PortalNavItem } from './PortalNav'
import SectionIcon from './SectionIcon'
import { useNotices } from './useNotices'
import { usePackages } from './usePackages'

export type PortalTabBarLabels = {
  nav: string
  tabs: Record<(typeof TAB_BAR_SECTIONS)[number] | 'more', string>
  moreTitle: string
  close: string
  unreadBadge: string
  pendingBadge: string
}

type Props = { items: PortalNavItem[]; labels: PortalTabBarLabels }

/** Barra de pestañas inferior en móvil, como en una app nativa; el resto de secciones va en «Más». */
export default function PortalTabBar({ items, labels }: Props) {
  const pathname = usePathname()
  const { unread } = useNotices()
  const { pending } = usePackages()
  const [moreOpen, setMoreOpen] = useState(false)
  const [lastPath, setLastPath] = useState(pathname)

  // Al navegar, la hoja «Más» se cierra (estado derivado de la ruta, sin efecto).
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setMoreOpen(false)
  }

  useEffect(() => {
    if (!moreOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMoreOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [moreOpen])

  const tabIds: readonly string[] = TAB_BAR_SECTIONS
  const tabs = items.filter((item) => tabIds.includes(item.id))
  const rest = items.filter((item) => !tabIds.includes(item.id))
  const active = (item: PortalNavItem) => isActiveItem(item, items.indexOf(item), pathname)
  const moreActive = rest.some(active)
  const badgeFor = (id: string) =>
    id === 'notices' ? { count: unread, label: labels.unreadBadge } : id === 'packages' ? { count: pending, label: labels.pendingBadge } : null

  return (
    <>
      {moreOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button type="button" aria-label={labels.close} onClick={() => setMoreOpen(false)} className="absolute inset-0 bg-black/60" />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={labels.moreTitle}
            className="absolute inset-x-0 bottom-0 rounded-t-3xl border-t border-line bg-surface px-4 pt-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))]"
          >
            <span aria-hidden className="mx-auto block h-1 w-10 rounded-full bg-line" />
            <p className="mt-4 px-2 text-xs uppercase tracking-[0.25em] text-accent">{labels.moreTitle}</p>
            <ul className="mt-3 grid grid-cols-2 gap-2">
              {rest.map((item) => {
                const badge = badgeFor(item.id)
                return (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      aria-current={active(item) ? 'page' : undefined}
                      className={`flex items-center gap-3 rounded-2xl border p-4 text-sm ${active(item) ? 'border-accent text-accent' : 'border-line text-white'}`}
                    >
                      <SectionIcon id={item.id as PortalSectionId} />
                      <span className="min-w-0 flex-1">{item.label}</span>
                      {badge && <Badge count={badge.count} label={badge.label} />}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      )}

      <nav
        aria-label={labels.nav}
        className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-black/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden print:hidden"
      >
        <ul className="grid grid-cols-5">
          {tabs.map((item) => {
            const on = active(item)
            const badge = badgeFor(item.id)
            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  aria-current={on ? 'page' : undefined}
                  className={`relative flex flex-col items-center gap-1 pt-2.5 pb-2 text-[0.65rem] ${on ? 'text-accent' : 'text-muted'}`}
                >
                  <SectionIcon id={item.id as PortalSectionId} />
                  {labels.tabs[item.id as keyof PortalTabBarLabels['tabs']]}
                  {badge && badge.count > 0 && (
                    <span className="absolute top-1.5 left-1/2 ml-2">
                      <Badge count={badge.count} label={badge.label} compact />
                    </span>
                  )}
                </Link>
              </li>
            )
          })}
          <li>
            <button
              type="button"
              aria-expanded={moreOpen}
              aria-haspopup="dialog"
              onClick={() => setMoreOpen((open) => !open)}
              className={`relative flex w-full flex-col items-center gap-1 pt-2.5 pb-2 text-[0.65rem] ${moreActive || moreOpen ? 'text-accent' : 'text-muted'}`}
            >
              <SectionIcon id="more" />
              {labels.tabs.more}
              {/* Los paquetes viven en «Más»: su contador se muestra en la pestaña. */}
              {pending > 0 && (
                <span className="absolute top-1.5 left-1/2 ml-2">
                  <Badge count={pending} label={labels.pendingBadge} compact />
                </span>
              )}
            </button>
          </li>
        </ul>
      </nav>
    </>
  )
}
