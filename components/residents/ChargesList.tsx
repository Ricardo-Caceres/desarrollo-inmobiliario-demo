'use client'

import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { fill } from '@/lib/i18n/fill'
import { type ChargeStatus, chargeStatus } from '@/lib/residents/account'
import { formatCents, formatDateKey } from '@/lib/residents/format'
import type { Charge } from '@/lib/residents/schema'
import { chargeLabel } from './chargeLabel'
import { usePortal } from './PortalProvider'
import { useAccount } from './useAccount'

type Props = {
  locale: Locale
  dict: Dictionary['residents']
  selected: string[]
  onToggle: (chargeId: string) => void
  onPay: () => void
}

const rowClass = 'grid gap-1 p-4 md:grid-cols-[2rem_minmax(0,2fr)_1fr_1fr_1fr] md:items-center md:gap-4'
const statusClass: Record<ChargeStatus, string> = {
  paid: 'border-line text-muted',
  pending: 'border-accent text-accent',
  overdue: 'border-red-400 text-red-400',
}

// Sin pagar primero (por vencimiento), luego lo pagado (lo más reciente primero).
function sortCharges(charges: Charge[], paid: Set<string>): Charge[] {
  const rank = (c: Charge) => (paid.has(c.id) ? 1 : 0)
  return [...charges].sort(
    (a, b) => rank(a) - rank(b) || (rank(a) ? b.dueDate.localeCompare(a.dueDate) : a.dueDate.localeCompare(b.dueDate)) || a.id.localeCompare(b.id),
  )
}

export default function ChargesList({ locale, dict, selected, onToggle, onPay }: Props) {
  const c = dict.payments.charges
  const { ready } = usePortal()
  const { charges, payments, lateFees, current } = useAccount()
  if (!ready) return <p className="text-muted">{dict.payments.loading}</p>

  const statuses = new Map(charges.map((charge) => [charge.id, chargeStatus(charge, payments, current)]))
  const paid = new Set(charges.filter((x) => statuses.get(x.id) === 'paid').map((x) => x.id))
  const total = charges.filter((x) => selected.includes(x.id)).reduce((sum, x) => sum + x.amount, 0)
  const date = (key: string) => formatDateKey(key, locale, { day: 'numeric', month: 'short', year: 'numeric' })

  return (
    <section aria-labelledby="charges-title" className="min-w-0">
      <h2 id="charges-title" className="font-display text-3xl">
        {c.title}
      </h2>
      {charges.length === 0 && <p className="mt-4 text-sm text-muted">{c.empty}</p>}
      <div className={`mt-4 border border-line bg-line ${charges.length ? '' : 'hidden'}`}>
        <div aria-hidden className={`${rowClass} hidden bg-surface text-xs uppercase tracking-[0.15em] text-muted md:grid`}>
          <span />
          <span>{c.columns.concept}</span>
          <span>{c.columns.due}</span>
          <span>{c.columns.status}</span>
          <span className="text-right">{c.columns.amount}</span>
        </div>
        <ul className="flex flex-col gap-px">
          {sortCharges(charges, paid).map((charge) => {
            const status = statuses.get(charge.id) as ChargeStatus
            const label = chargeLabel(charge, locale, c.concepts)
            return (
              <li key={charge.id} className={`${rowClass} bg-black`}>
                <span>
                  {status !== 'paid' && (
                    <input
                      type="checkbox"
                      aria-label={fill(c.select, { name: label })}
                      checked={selected.includes(charge.id)}
                      onChange={() => onToggle(charge.id)}
                      className="h-5 w-5 accent-[var(--color-accent)]"
                    />
                  )}
                </span>
                <span className="min-w-0 break-words">{label}</span>
                <span className="text-sm text-muted">
                  <span className="md:hidden">{fill(c.due, { date: date(charge.dueDate) })}</span>
                  <span className="hidden md:inline">{date(charge.dueDate)}</span>
                </span>
                <span>
                  <span className={`inline-block border px-2 py-0.5 text-[0.65rem] uppercase tracking-[0.15em] ${statusClass[status]}`}>
                    {c.status[status]}
                  </span>
                </span>
                <span className="font-display text-xl md:text-right">{formatCents(charge.amount, locale)}</span>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <p aria-live="polite" className="text-sm">
          {c.selectedTotal}: <span className="font-display text-2xl text-accent">{formatCents(total, locale)}</span>
          {selected.length === 0 && <span className="ml-3 text-muted">{c.pickPrompt}</span>}
        </p>
        <button
          type="button"
          disabled={selected.length === 0}
          onClick={onPay}
          className="bg-accent-strong px-6 py-3 text-xs font-medium uppercase tracking-[0.2em] text-black hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
        >
          {c.payCta}
        </button>
      </div>

      {lateFees.length > 0 && (
        <div className="mt-8 border border-line p-4">
          <h3 className="text-xs uppercase tracking-[0.15em] text-muted">{c.lateFeesTitle}</h3>
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            {lateFees.map((fee) => (
              <li key={fee.id} className="flex flex-wrap justify-between gap-x-4">
                <span className="min-w-0 break-words text-muted">{chargeLabel(fee, locale, c.concepts)}</span>
                <span>{formatCents(fee.amount, locale)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">{c.lateFeesNote}</p>
        </div>
      )}
    </section>
  )
}
