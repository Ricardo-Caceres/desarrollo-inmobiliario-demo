'use client'

import { useId, useState } from 'react'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { fill } from '@/lib/i18n/fill'
import { formatInstant } from '@/lib/residents/format'
import type { Ticket, TicketStatus } from '@/lib/residents/schema'
import { canTransition, rateAndClose, reopenTicket } from '@/lib/residents/tickets'
import { badgeClass, secondaryButtonClass } from './formStyles'
import { usePortal } from './PortalProvider'
import { useTickets } from './useTickets'

type Props = { locale: Locale; dict: Dictionary['residents'] }

const STATUS_CLASS: Record<TicketStatus, string> = {
  open: 'border-accent text-accent',
  inProgress: 'border-amber-400 text-amber-400',
  resolved: 'border-emerald-400 text-emerald-400',
  closed: 'border-line text-muted',
}
const dateTime: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }
const RATINGS = [1, 2, 3, 4, 5] as const

export default function TicketList({ locale, dict }: Props) {
  const s = dict.services
  const { ready } = usePortal()
  const { tickets } = useTickets()

  if (!ready) return <p className="text-muted">{dict.portal.loading}</p>

  return (
    <section aria-labelledby="ticket-list" className="flex min-w-0 flex-col gap-6">
      <h2 id="ticket-list" className="font-display text-3xl">
        {s.listTitle}
      </h2>
      <p className="text-xs leading-relaxed text-muted">{s.demoNote}</p>
      {tickets.length === 0 && <p className="text-sm text-muted">{s.empty}</p>}
      <ul className="flex flex-col gap-4">
        {tickets.map((ticket) => (
          <TicketCard key={ticket.id} ticket={ticket} locale={locale} dict={dict} />
        ))}
      </ul>
    </section>
  )
}

function TicketCard({ ticket, locale, dict }: { ticket: Ticket; locale: Locale; dict: Dictionary['residents'] }) {
  const s = dict.services
  const id = useId()
  const { dispatch, now } = usePortal()
  const [rating, setRating] = useState<number | null>(null)

  function close() {
    const closed = rating && rateAndClose(ticket, rating, now())
    if (closed) dispatch({ type: 'saveTicket', ticket: closed })
  }
  function reopen() {
    const reopened = reopenTicket(ticket, now())
    if (reopened) dispatch({ type: 'saveTicket', ticket: reopened })
  }

  return (
    <li className="min-w-0 border border-line bg-surface p-5 md:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`${badgeClass} ${STATUS_CLASS[ticket.status]}`}>{s.statuses[ticket.status]}</span>
        <span className={`${badgeClass} border-line text-muted`}>{s.categories[ticket.category]}</span>
        <span className={`${badgeClass} border-line text-muted`}>{s.locations[ticket.location]}</span>
        {ticket.priority === 'high' && <span className={`${badgeClass} border-red-400 text-red-400`}>{s.priorities.high}</span>}
        <span className="text-xs text-muted">{fill(s.folio, { folio: ticket.folio })}</span>
      </div>
      <h3 className="mt-3 break-words font-display text-xl">{ticket.title}</h3>
      <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-muted">{ticket.description}</p>
      <p className="mt-2 text-xs text-muted">
        {fill(s.reportedOn, { date: formatInstant(ticket.createdAt, locale, dateTime) })} · {s.priorities[ticket.priority]}
      </p>

      <h4 className="mt-4 text-xs uppercase tracking-[0.15em] text-accent">{s.historyTitle}</h4>
      <ol className="mt-2 flex flex-col gap-2 border-l border-line pl-4">
        {ticket.history.map((entry) => (
          <li key={`${entry.status}-${entry.at}`} className="text-sm">
            <span>{s.statuses[entry.status]}</span>
            <span className="text-xs text-muted"> · {formatInstant(entry.at, locale, dateTime)}</span>
            {entry.note && <span className="block text-xs text-muted">{fill(s.adminNote, { note: entry.note[locale] })}</span>}
          </li>
        ))}
      </ol>

      {ticket.status === 'resolved' && (
        <div className="mt-5 flex flex-col gap-4 border-t border-line pt-4 print:hidden">
          <p className="text-sm text-muted">{s.resolvedHint}</p>
          <fieldset className="min-w-0">
            <legend className="mb-2 text-xs uppercase tracking-[0.15em] text-muted">{s.rate}</legend>
            <div className="flex flex-wrap gap-4">
              {RATINGS.map((n) => (
                <label key={n} className="flex items-center gap-2 text-sm">
                  <input type="radio" name={`${id}-rating`} value={n} checked={rating === n} onChange={() => setRating(n)} />
                  {fill(s.ratingOption, { n })}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              aria-label={fill(s.closeNamed, { folio: ticket.folio })}
              disabled={!rating || !canTransition(ticket.status, 'closed')}
              onClick={close}
              className={secondaryButtonClass}
            >
              {s.close}
            </button>
            <button type="button" aria-label={fill(s.reopenNamed, { folio: ticket.folio })} onClick={reopen} className={secondaryButtonClass}>
              {s.reopen}
            </button>
          </div>
        </div>
      )}
      {ticket.status === 'closed' && ticket.rating && <p className="mt-4 text-sm text-accent">{fill(s.rated, { n: ticket.rating })}</p>}
    </li>
  )
}
