'use client'

import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { fill } from '@/lib/i18n/fill'
import { formatCents, formatDateKey } from '@/lib/residents/format'
import { usePortal } from './PortalProvider'
import { useAccount } from './useAccount'

type Props = { locale: Locale; dict: Dictionary['residents'] }

export default function AccountSummary({ locale, dict }: Props) {
  const s = dict.payments.summary
  const { ready } = usePortal()
  const { summary } = useAccount()
  if (!ready) return <p className="text-muted">{dict.payments.loading}</p>
  const hasOverdue = summary.overdue > 0

  return (
    <section aria-labelledby="account-summary" className="min-w-0 border border-line bg-surface p-6 md:p-8">
      <h2 id="account-summary" className="text-xs uppercase tracking-[0.25em] text-accent">
        {s.title}
      </h2>
      <dl className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="text-xs uppercase tracking-[0.15em] text-muted">{s.balance}</dt>
          <dd className="mt-1 font-display text-3xl">{formatCents(summary.balance, locale)}</dd>
        </div>
        <div className={hasOverdue ? 'border-l-2 border-red-400 pl-3' : ''}>
          <dt className="text-xs uppercase tracking-[0.15em] text-muted">{s.overdue}</dt>
          <dd className={`mt-1 font-display text-3xl ${hasOverdue ? 'text-red-400' : ''}`}>{formatCents(summary.overdue, locale)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.15em] text-muted">{s.nextDue}</dt>
          <dd className="mt-1">
            {summary.nextDue ? (
              <>
                <span className="block font-display text-3xl">{formatCents(summary.nextDue.amount, locale)}</span>
                <span className="text-sm text-muted">
                  {formatDateKey(summary.nextDue.date, locale, { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </>
            ) : (
              <span className="text-muted">{s.nextDueNone}</span>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.15em] text-muted">{s.paidThisYear}</dt>
          <dd className="mt-1 font-display text-3xl">{formatCents(summary.paidThisYear, locale)}</dd>
        </div>
      </dl>
      {summary.balance === 0 && <p className="mt-4 text-sm text-muted">{s.upToDate}</p>}
      {summary.lateFees > 0 && (
        <p className="mt-4 text-sm text-muted">{fill(s.lateFees, { amount: formatCents(summary.lateFees, locale) })}</p>
      )}
    </section>
  )
}
