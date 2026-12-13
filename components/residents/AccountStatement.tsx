'use client'

import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { fill } from '@/lib/i18n/fill'
import { statement } from '@/lib/residents/account'
import { formatCents, formatDateKey } from '@/lib/residents/format'
import { chargeLabel } from './chargeLabel'
import { usePortal } from './PortalProvider'
import { useAccount } from './useAccount'

type Props = { locale: Locale; dict: Dictionary['residents'] }

const rowClass = 'grid gap-1 p-4 md:grid-cols-[1fr_3fr_1fr_1fr] md:items-center md:gap-4'

export default function AccountStatement({ locale, dict }: Props) {
  const s = dict.payments.statement
  const { ready } = usePortal()
  const { charges, payments } = useAccount()
  const movements = statement(charges, payments).reverse()
  if (!ready || movements.length === 0) return null

  return (
    <section aria-labelledby="account-statement" className="min-w-0">
      <h2 id="account-statement" className="font-display text-3xl">
        {s.title}
      </h2>
      <div className="mt-4 border border-line bg-line">
        <div aria-hidden className={`${rowClass} hidden bg-surface text-xs uppercase tracking-[0.15em] text-muted md:grid`}>
          <span>{s.columns.date}</span>
          <span>{s.columns.description}</span>
          <span className="text-right">{s.columns.amount}</span>
          <span className="text-right">{s.columns.balance}</span>
        </div>
        <ul className="flex flex-col gap-px">
          {movements.map((m) => (
            <li key={m.id} className={`${rowClass} bg-black`}>
              <span className="text-sm text-muted">{formatDateKey(m.date, locale, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              <span className="min-w-0 break-words">
                {m.charge
                  ? chargeLabel(m.charge, locale, dict.payments.charges.concepts)
                  : fill(s.paymentLabel, { receipt: m.payment?.receiptNumber ?? '' })}
              </span>
              <span className={`md:text-right ${m.amount < 0 ? 'text-accent' : ''}`}>{formatCents(m.amount, locale)}</span>
              <span className="text-sm text-muted md:text-right">
                <span className="md:hidden">{s.columns.balance}: </span>
                {formatCents(m.balance, locale)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
