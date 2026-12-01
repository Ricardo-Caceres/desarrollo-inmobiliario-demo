'use client'

import { useId, useState } from 'react'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { formatPrice, localize } from '@/lib/content/queries'
import type { Development, PaymentPlan } from '@/lib/content/schema'
import { paymentSchedule } from '@/lib/units/payments'

type Props = {
  locale: Locale
  price: number
  currency: Development['currency']
  plans: PaymentPlan[]
  dict: Pick<Dictionary, 'units'>
}

export default function PaymentCalculator({ locale, price, currency, plans, dict }: Props) {
  const u = dict.units
  const [planId, setPlanId] = useState(plans[0].id)
  const groupId = useId()
  const plan = plans.find((p) => p.id === planId) ?? plans[0]
  const s = paymentSchedule(price, plan)
  const money = (n: number) => formatPrice(n, currency, locale)

  const rows = [
    { label: u.listPrice, value: money(s.listPrice) },
    ...(s.discount > 0 ? [{ label: `${u.discount} (${plan.discountPct}%)`, value: `− ${money(s.discount)}` }] : []),
    { label: `${u.downPayment} (${plan.downPaymentPct}%)`, value: money(s.downPayment) },
    ...(s.months > 0
      ? [
          { label: `${u.installmentsTotal} (${plan.installmentsPct}%)`, value: money(s.installmentsTotal) },
          { label: u.monthly, value: `${money(s.monthly)} × ${s.months}` },
        ]
      : []),
    ...(s.onDelivery > 0 ? [{ label: `${u.onDelivery} (${plan.onDeliveryPct}%)`, value: money(s.onDelivery) }] : []),
  ]

  return (
    <section aria-labelledby={`${groupId}-title`} className="border border-line bg-surface p-6 md:p-8">
      <h2 id={`${groupId}-title`} className="font-display text-3xl">
        {u.calculatorTitle}
      </h2>
      <fieldset className="mt-6">
        <legend className="text-xs uppercase tracking-[0.15em] text-muted">{u.plan}</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {plans.map((p) => (
            <label
              key={p.id}
              className="cursor-pointer border border-line px-3 py-1.5 text-sm text-muted transition-colors hover:border-accent hover:text-accent has-checked:border-accent has-checked:bg-accent has-checked:text-black has-focus-visible:outline has-focus-visible:outline-accent"
            >
              <input
                type="radio"
                name={groupId}
                value={p.id}
                checked={p.id === planId}
                onChange={() => setPlanId(p.id)}
                className="sr-only"
              />
              {localize(p.name, locale)}
            </label>
          ))}
        </div>
      </fieldset>
      <dl className="mt-6 divide-y divide-line border-t border-line" aria-live="polite">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-4 py-3 text-sm">
            <dt className="text-muted">{row.label}</dt>
            <dd className="text-right tabular-nums">{row.value}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-4 py-4">
          <dt>{u.finalPrice}</dt>
          <dd className="text-right font-display text-3xl text-accent tabular-nums">{money(s.finalPrice)}</dd>
        </div>
      </dl>
      <p className="mt-4 text-xs text-muted">{u.estimateNote}</p>
    </section>
  )
}
