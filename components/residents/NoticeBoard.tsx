'use client'

import { useState } from 'react'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { fill } from '@/lib/i18n/fill'
import { formatInstant } from '@/lib/residents/format'
import { filterNotices, isActive, type NoticeFilter } from '@/lib/residents/notices'
import { NOTICE_CATEGORIES, type Notice } from '@/lib/residents/schema'
import { usePortal } from './PortalProvider'
import { useNotices } from './useNotices'

type Props = { locale: Locale; dict: Dictionary['residents'] }
type Source = 'all' | Notice['source']

const SOURCES: Source[] = ['all', 'admin', 'neighbor']
const dateTime: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }

const labelClass = 'mb-2 block text-xs uppercase tracking-[0.15em] text-muted'
const badgeClass = 'border px-2 py-0.5 text-[0.65rem] uppercase tracking-[0.15em]'
const chipClass = (selected: boolean) =>
  `border px-4 py-2 text-sm ${selected ? 'border-accent bg-surface text-accent' : 'border-line text-muted hover:text-white'}`

export default function NoticeBoard({ locale, dict }: Props) {
  const n = dict.notices
  const { dispatch, ready, resident, state } = usePortal()
  const { notices, unread, readIds, current } = useNotices()
  const [source, setSource] = useState<Source>('all')
  const [category, setCategory] = useState<Notice['category'] | 'all'>('all')
  const [openId, setOpenId] = useState<string | null>(null)

  if (!ready) return <p className="text-muted">{dict.portal.loading}</p>

  const filter: NoticeFilter = {
    ...(source !== 'all' ? { source } : {}),
    ...(category !== 'all' ? { category } : {}),
  }
  const visible = filterNotices(notices, filter)
  const ownIds = new Set(state.notices.filter((x) => x.authorId === resident.id).map((x) => x.id))

  function toggle(notice: Notice) {
    const opening = openId !== notice.id
    setOpenId(opening ? notice.id : null)
    if (opening) dispatch({ type: 'markNoticeRead', noticeId: notice.id })
  }

  function validity(notice: Notice): string | null {
    const from = notice.startsAt && formatInstant(notice.startsAt, locale, dateTime)
    const to = notice.endsAt && formatInstant(notice.endsAt, locale, dateTime)
    if (from && to) return fill(n.validity, { from, to })
    if (to) return fill(n.validityUntil, { to })
    if (from) return fill(n.validityFrom, { from })
    return null
  }

  return (
    <section aria-labelledby="notice-board" className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="notice-board" className="font-display text-3xl">
          {n.boardTitle}
        </h2>
        <button
          type="button"
          disabled={unread === 0}
          onClick={() => dispatch({ type: 'markAllNoticesRead', noticeIds: notices.map((x) => x.id) })}
          className="border border-line px-4 py-2 text-xs uppercase tracking-[0.15em] text-muted hover:border-accent hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {n.markAllRead}
        </button>
      </div>

      <div>
        <p className={labelClass}>{n.sourceLabel}</p>
        <div className="flex flex-wrap gap-2">
          {SOURCES.map((s) => (
            <button key={s} type="button" aria-pressed={s === source} onClick={() => setSource(s)} className={chipClass(s === source)}>
              {n.sources[s]}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className={labelClass}>{n.categoryLabel}</p>
        <div className="flex flex-wrap gap-2">
          {(['all', ...NOTICE_CATEGORIES] as const).map((c) => (
            <button key={c} type="button" aria-pressed={c === category} onClick={() => setCategory(c)} className={chipClass(c === category)}>
              {c === 'all' ? n.allCategories : n.categories[c]}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 && <p className="text-sm text-muted">{n.empty}</p>}
      <ul className="flex flex-col gap-px border border-line bg-line empty:hidden">
        {visible.map((notice) => {
          const isOpen = openId === notice.id
          const isUnread = !readIds.includes(notice.id)
          const range = validity(notice)
          const ended = notice.endsAt !== undefined && !isActive(notice, current)
          const author = notice.source === 'admin' ? n.byAdmin : `${dict.portal.unit} ${notice.authorLabel ?? ''}`.trim()
          return (
            <li key={notice.id} className={`bg-black ${notice.priority === 'urgent' && !ended ? 'border-l-2 border-red-400' : ''}`}>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`${notice.id}-body`}
                onClick={() => toggle(notice)}
                className="block w-full min-w-0 p-4 text-left hover:bg-surface md:p-5"
              >
                <span className="flex flex-wrap items-center gap-2">
                  {isUnread && (
                    <>
                      <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-accent" />
                      <span className="sr-only">{n.unread}</span>
                    </>
                  )}
                  <span className={`${badgeClass} border-line text-muted`}>{n.categories[notice.category]}</span>
                  {notice.priority === 'urgent' && <span className={`${badgeClass} border-red-400 text-red-400`}>{n.urgent}</span>}
                  {notice.pinned && <span className={`${badgeClass} border-accent text-accent`}>{n.pinned}</span>}
                  {ended && <span className={`${badgeClass} border-line text-muted`}>{n.ended}</span>}
                </span>
                <span className="mt-2 block font-display text-xl break-words">{notice.title[locale]}</span>
                <span className="mt-1 block text-xs text-muted">
                  {fill(n.publishedBy, {
                    author,
                    date: formatInstant(notice.publishedAt, locale, { day: 'numeric', month: 'long', year: 'numeric' }),
                  })}
                </span>
                {range && <span className="mt-1 block text-xs text-accent">{range}</span>}
              </button>
              {isOpen && (
                <div id={`${notice.id}-body`} className="px-4 pb-4 md:px-5 md:pb-5">
                  <p className="whitespace-pre-line break-words text-sm leading-relaxed text-muted">{notice.body[locale]}</p>
                </div>
              )}
              {ownIds.has(notice.id) && (
                <div className="px-4 pb-4 md:px-5 md:pb-5">
                  <button
                    type="button"
                    aria-label={fill(n.deleteNamed, { title: notice.title[locale] })}
                    onClick={() => dispatch({ type: 'deleteNotice', noticeId: notice.id })}
                    className="border border-line px-3 py-1.5 text-xs uppercase tracking-[0.15em] text-muted hover:border-accent hover:text-white"
                  >
                    {n.delete}
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
