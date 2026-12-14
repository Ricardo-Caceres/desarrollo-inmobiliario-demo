'use client'

import Link from 'next/link'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { formatCents } from '@/lib/residents/format'
import { usePortal } from './PortalProvider'
import { useAccount } from './useAccount'

type Props = { locale: Locale; dict: Dictionary['residents'] }

/** Tarjeta del inicio: saldo y vencido, con enlace a Pagos. */
export default function AccountCard({ locale, dict }: Props) {
  const s = dict.payments.summary
  const { ready } = usePortal()
  const { summary } = useAccount()
  const hasOverdue = summary.overdue > 0

  return (
    <div className="border border-line bg-surface p-6 md:p-8">
      <p className="text-xs uppercase tracking-[0.25em] text-accent">{dict.home.accountTitle}</p>
      {ready ? (
        <dl className="mt-3 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-[0.15em] text-muted">{s.balance}</dt>
            <dd className="mt-1 font-display text-3xl break-words">{formatCents(summary.balance, locale)}</dd>
          </div>
          {/* Apilados en pantallas angostas: los montos en MXN no caben lado a lado a 375 px. */}
          <div className={hasOverdue ? 'border-t-2 border-red-400 pt-3 sm:border-t-0 sm:border-l-2 sm:pt-0 sm:pl-3' : ''}>
            <dt className="text-xs uppercase tracking-[0.15em] text-muted">{s.overdue}</dt>
            <dd className={`mt-1 font-display text-3xl break-words ${hasOverdue ? 'text-red-400' : ''}`}>{formatCents(summary.overdue, locale)}</dd>
          </div>
        </dl>
      ) : (
        <p className="mt-3 text-muted">{dict.portal.loading}</p>
      )}
      {ready && (
        <Link
          href={`/${locale}/residents/payments`}
          className="mt-5 inline-block bg-accent-strong px-6 py-3 text-xs font-medium uppercase tracking-[0.2em] text-black hover:bg-accent"
        >
          {dict.home.accountCta}
        </Link>
      )}
    </div>
  )
}
