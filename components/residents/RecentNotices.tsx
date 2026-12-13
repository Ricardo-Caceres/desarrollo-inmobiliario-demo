'use client'

import Link from 'next/link'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { formatInstant } from '@/lib/residents/format'
import { isActive, recentNotices } from '@/lib/residents/notices'
import { usePortal } from './PortalProvider'
import { useNotices } from './useNotices'

type Props = { locale: Locale; dict: Dictionary['residents'] }

export default function RecentNotices({ locale, dict }: Props) {
  const n = dict.notices
  const { ready } = usePortal()
  const { notices, readIds, current } = useNotices()
  const recent = recentNotices(notices, current, 3)

  return (
    <section aria-labelledby="recent-notices" className="border border-line bg-surface p-6 md:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="recent-notices" className="text-xs uppercase tracking-[0.25em] text-accent">
          {n.recentTitle}
        </h2>
        <Link href={`/${locale}/residents/notices`} className="text-xs uppercase tracking-[0.15em] hover:text-accent">
          {n.viewAll} →
        </Link>
      </div>
      {!ready && <p className="mt-3 text-muted">{dict.portal.loading}</p>}
      <ul className="mt-4 flex flex-col gap-3">
        {recent.map((notice) => {
          const urgent = notice.priority === 'urgent' && isActive(notice, current)
          return (
            <li key={notice.id} className={urgent ? 'border-l-2 border-red-400 pl-3' : ''}>
              <Link href={`/${locale}/residents/notices`} className="block min-w-0 hover:text-accent">
                <span className="flex flex-wrap items-center gap-2">
                  {!readIds.includes(notice.id) && (
                    <>
                      <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-accent" />
                      <span className="sr-only">{n.unread}</span>
                    </>
                  )}
                  {urgent && <span className="border border-red-400 px-2 py-0.5 text-[0.65rem] uppercase tracking-[0.15em] text-red-400">{n.urgent}</span>}
                  <span className="break-words font-display text-lg">{notice.title[locale]}</span>
                </span>
                <span className="mt-0.5 block text-xs text-muted">
                  {n.categories[notice.category]} · {formatInstant(notice.publishedAt, locale, { day: 'numeric', month: 'long' })}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
