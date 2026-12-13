'use client'

import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { formatCents, formatInstant } from '@/lib/residents/format'
import type { Payment } from '@/lib/residents/schema'
import { chargeLabel } from './chargeLabel'
import { usePortal } from './PortalProvider'
import { useAccount } from './useAccount'

type Props = { locale: Locale; dict: Dictionary['residents']; payment: Payment; onClose: () => void }

// Recibo imprimible: al imprimir solo se ve este bloque (el resto de la página lleva print:hidden).
export default function Receipt({ locale, dict, payment, onClose }: Props) {
  const r = dict.payments.receipt
  const { resident } = usePortal()
  const { charges } = useAccount()
  const items = charges.filter((c) => payment.chargeIds.includes(c.id))
  const rows: [string, string][] = [
    [r.number, payment.receiptNumber],
    [r.folio, payment.reference],
    [r.date, formatInstant(payment.paidAt, locale, { dateStyle: 'long', timeStyle: 'short' })],
    [r.method, dict.payments.pay.methods[payment.method]],
    [r.resident, resident.name],
    [r.unit, resident.unit],
  ]

  return (
    <article aria-labelledby="receipt-title" className="min-w-0 border border-line bg-surface p-6 md:p-8 print:border-0 print:bg-white print:p-0 print:text-black">
      <h2 id="receipt-title" className="font-display text-3xl text-accent print:text-black">
        {r.title}
      </h2>
      <dl className="mt-5 grid gap-4 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs uppercase tracking-[0.15em] text-muted print:text-black">{label}</dt>
            <dd className="mt-1 break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <h3 className="mt-6 text-xs uppercase tracking-[0.15em] text-muted print:text-black">{r.concepts}</h3>
      <ul className="mt-2 flex flex-col gap-2 text-sm">
        {items.map((c) => (
          <li key={c.id} className="flex flex-wrap justify-between gap-x-4 border-b border-line pb-2 print:border-black">
            <span className="min-w-0 break-words">{chargeLabel(c, locale, dict.payments.charges.concepts)}</span>
            <span>{formatCents(c.amount, locale)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-right">
        {r.total}: <span className="font-display text-3xl">{formatCents(payment.amount, locale)}</span>
      </p>
      <p className="mt-4 text-xs text-muted print:text-black">{r.disclaimer}</p>
      <div className="mt-6 flex flex-wrap gap-3 print:hidden">
        <button type="button" onClick={() => window.print()} className="bg-accent-strong px-6 py-3 text-xs font-medium uppercase tracking-[0.2em] text-black hover:bg-accent">
          {r.print}
        </button>
        <button type="button" onClick={onClose} className="border border-line px-6 py-3 text-xs uppercase tracking-[0.2em] text-muted hover:border-accent hover:text-white">
          {r.close}
        </button>
      </div>
    </article>
  )
}
