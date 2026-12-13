'use client'

import { useState } from 'react'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { fill } from '@/lib/i18n/fill'
import { chargeStatus } from '@/lib/residents/account'
import { formatCents } from '@/lib/residents/format'
import type { Payment } from '@/lib/residents/schema'
import AccountStatement from './AccountStatement'
import AccountSummary from './AccountSummary'
import ChargesList from './ChargesList'
import PayPanel from './PayPanel'
import PaymentHistory from './PaymentHistory'
import Receipt from './Receipt'
import { useAccount } from './useAccount'

type Props = { locale: Locale; dict: Dictionary['residents'] }

/** Orquesta selección de cargos, panel de pago y recibo; al imprimir solo queda el recibo. */
export default function PaymentsView({ locale, dict }: Props) {
  const { charges, payments, current } = useAccount()
  const [selected, setSelected] = useState<string[]>([])
  const [paying, setPaying] = useState(false)
  const [receiptId, setReceiptId] = useState<string | null>(null)
  const [confirmation, setConfirmation] = useState<string | null>(null)

  // Solo cuentan los cargos que siguen sin pagar (p. ej. tras un reinicio de la demo).
  const unpaid = new Set(charges.filter((c) => chargeStatus(c, payments, current) !== 'paid').map((c) => c.id))
  const chargeIds = selected.filter((id) => unpaid.has(id))
  const receipt = payments.find((p) => p.id === receiptId)

  const toggle = (id: string) => setSelected((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]))

  function paid(payment: Payment) {
    setPaying(false)
    setSelected([])
    setReceiptId(payment.id)
    setConfirmation(
      fill(dict.payments.confirmation, { amount: formatCents(payment.amount, locale), receipt: payment.receiptNumber }),
    )
  }

  return (
    <div className="mt-10 flex flex-col gap-12">
      <div className="flex flex-col gap-12 print:hidden">
        <AccountSummary locale={locale} dict={dict} />
        <ChargesList locale={locale} dict={dict} selected={chargeIds} onToggle={toggle} onPay={() => setPaying(true)} />
        {paying && chargeIds.length > 0 && (
          <PayPanel locale={locale} dict={dict} chargeIds={chargeIds} onCancel={() => setPaying(false)} onPaid={paid} />
        )}
        {confirmation && (
          <p role="status" className="border border-accent p-4 text-sm text-accent">
            {confirmation}
          </p>
        )}
      </div>
      {receipt && (
        <Receipt
          locale={locale}
          dict={dict}
          payment={receipt}
          onClose={() => {
            setReceiptId(null)
            setConfirmation(null)
          }}
        />
      )}
      <div className="flex flex-col gap-12 print:hidden">
        <PaymentHistory
          locale={locale}
          dict={dict}
          onView={(payment) => {
            setConfirmation(null)
            setReceiptId(payment.id)
          }}
        />
        <AccountStatement locale={locale} dict={dict} />
      </div>
    </div>
  )
}
