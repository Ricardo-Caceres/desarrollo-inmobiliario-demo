'use client'

import { useId, useState } from 'react'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { type PayError, payCharges } from '@/lib/residents/account'
import { PAYMENT_INSTRUCTIONS } from '@/lib/residents/account-data'
import { formatCents } from '@/lib/residents/format'
import { PAYMENT_METHODS, type Payment, type PaymentMethod } from '@/lib/residents/schema'
import { usePortal } from './PortalProvider'
import { useAccount } from './useAccount'

type Props = {
  locale: Locale
  dict: Dictionary['residents']
  chargeIds: string[]
  onCancel: () => void
  onPaid: (payment: Payment) => void
}

const chipClass = (selected: boolean) =>
  `border px-4 py-2 text-sm ${selected ? 'border-accent bg-surface text-accent' : 'border-line text-muted hover:text-white'}`
const confirmClass = 'bg-accent-strong px-6 py-3 text-xs font-medium uppercase tracking-[0.2em] text-black hover:bg-accent'

/** Token legible y único por instante para el folio; en producción lo daría el procesador de pagos. */
const tokenFor = (now: Date) => now.getTime().toString(36).toUpperCase()

// Pago simulado: no hay campos de tarjeta ni cobro real, solo se registra el pago en el estado.
export default function PayPanel({ locale, dict, chargeIds, onCancel, onPaid }: Props) {
  const p = dict.payments.pay
  const id = useId()
  const { dispatch, now } = usePortal()
  const { charges, payments } = useAccount()
  const [method, setMethod] = useState<PaymentMethod>('card')
  const [error, setError] = useState<PayError | null>(null)
  const total = charges.filter((c) => chargeIds.includes(c.id)).reduce((sum, c) => sum + c.amount, 0)

  function confirm() {
    const current = now()
    const result = payCharges(charges, payments, chargeIds, method, current, () => tokenFor(current))
    if (!result.ok) return setError(result.error)
    setError(null)
    dispatch({ type: 'pay', payment: result.payment })
    onPaid(result.payment)
  }

  const cta = { card: p.cardCta, spei: p.speiCta, oxxo: p.oxxoCta }[method]

  return (
    <section aria-labelledby={`${id}-title`} className="min-w-0 border border-line bg-surface p-6">
      <h2 id={`${id}-title`} className="font-display text-2xl text-accent">
        {p.title}
      </h2>
      <p className="mt-3 text-sm">
        {p.total}: <span className="font-display text-2xl">{formatCents(total, locale)}</span>
      </p>
      <fieldset className="mt-5">
        <legend className="mb-2 text-xs uppercase tracking-[0.15em] text-muted">{p.method}</legend>
        <div className="flex flex-wrap gap-2">
          {PAYMENT_METHODS.map((m) => (
            <label key={m} className={`${chipClass(method === m)} cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent`}>
              <input type="radio" name={`${id}-method`} value={m} checked={method === m} onChange={() => setMethod(m)} className="sr-only" />
              {p.methods[m]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-5 text-sm">
        {method === 'card' && <p className="text-muted">{p.cardNote}</p>}
        {method === 'spei' && (
          <>
            <p className="text-muted">{p.speiIntro}</p>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              <Detail label={p.clabe} value={PAYMENT_INSTRUCTIONS.clabe} mono />
              <Detail label={p.beneficiary} value={p.beneficiaryName} />
              <Detail label={p.speiReference} value={PAYMENT_INSTRUCTIONS.speiReference} mono />
            </dl>
          </>
        )}
        {method === 'oxxo' && (
          <>
            <p className="text-muted">{p.oxxoIntro}</p>
            <dl className="mt-3">
              <Detail label={p.oxxoReference} value={PAYMENT_INSTRUCTIONS.oxxoReference} mono />
            </dl>
          </>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-400">
          {p.errors[error]}
        </p>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={confirm} className={confirmClass}>
          {cta}
        </button>
        <button type="button" onClick={onCancel} className="border border-line px-6 py-3 text-xs uppercase tracking-[0.2em] text-muted hover:border-accent hover:text-white">
          {p.cancel}
        </button>
      </div>
    </section>
  )
}

function Detail({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs uppercase tracking-[0.15em] text-muted">{label}</dt>
      <dd className={`mt-1 break-words ${mono ? 'font-mono tracking-wider' : ''}`}>{value}</dd>
    </div>
  )
}
