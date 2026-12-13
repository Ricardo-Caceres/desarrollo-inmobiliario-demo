'use client'

import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { fill } from '@/lib/i18n/fill'
import { formatCents, formatInstant } from '@/lib/residents/format'
import type { Payment } from '@/lib/residents/schema'
import { usePortal } from './PortalProvider'
import { useAccount } from './useAccount'

type Props = { locale: Locale; dict: Dictionary['residents']; onView: (payment: Payment) => void }

const rowClass = 'grid gap-1 p-4 md:grid-cols-[1fr_1fr_1fr_1fr_auto] md:items-center md:gap-4'

export default function PaymentHistory({ locale, dict, onView }: Props) {
  const h = dict.payments.history
  const { ready } = usePortal()
  const { payments } = useAccount()
  const sorted = [...payments].sort((a, b) => b.paidAt.localeCompare(a.paidAt) || a.id.localeCompare(b.id))

  return (
    <section aria-labelledby="payment-history" className="min-w-0">
      <h2 id="payment-history" className="font-display text-3xl">
        {h.title}
      </h2>
      {ready && sorted.length === 0 && <p className="mt-4 text-sm text-muted">{h.empty}</p>}
      {sorted.length > 0 && (
        <div className="mt-4 border border-line bg-line">
          <div aria-hidden className={`${rowClass} hidden bg-surface text-xs uppercase tracking-[0.15em] text-muted md:grid`}>
            <span>{h.columns.date}</span>
            <span>{h.columns.receipt}</span>
            <span>{h.columns.method}</span>
            <span>{h.columns.amount}</span>
            <span className="w-28" />
          </div>
          <ul className="flex flex-col gap-px">
            {sorted.map((payment) => (
              <li key={payment.id} className={`${rowClass} bg-black`}>
                <span>{formatInstant(payment.paidAt, locale, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                <span className="min-w-0 break-words text-sm text-muted">{payment.receiptNumber}</span>
                <span className="text-sm text-muted">{dict.payments.pay.methods[payment.method]}</span>
                <span className="font-display text-xl">{formatCents(payment.amount, locale)}</span>
                <button
                  type="button"
                  aria-label={fill(h.viewNamed, { receipt: payment.receiptNumber })}
                  onClick={() => onView(payment)}
                  className="w-fit border border-line px-3 py-1.5 text-xs uppercase tracking-[0.15em] text-muted hover:border-accent hover:text-white md:w-28"
                >
                  {h.view}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
