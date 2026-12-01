import type { PaymentPlan } from '@/lib/content/schema'

export type PaymentSchedule = {
  listPrice: number
  discount: number
  finalPrice: number
  downPayment: number
  installmentsTotal: number
  months: number
  /** Mensualidad redondeada a la unidad; informativa (el total exacto es installmentsTotal). */
  monthly: number
  onDelivery: number
}

const pctOf = (amount: number, pct: number) => Math.round((amount * pct) / 100)

/**
 * Desglose de pagos de una unidad con un plan: el descuento se aplica primero y el redondeo
 * se absorbe en el pago contra entrega, así las partes siempre suman el precio final.
 */
export function paymentSchedule(listPrice: number, plan: PaymentPlan): PaymentSchedule {
  const discount = pctOf(listPrice, plan.discountPct)
  const finalPrice = listPrice - discount
  const downPayment = pctOf(finalPrice, plan.downPaymentPct)
  const installmentsTotal = pctOf(finalPrice, plan.installmentsPct)
  const months = plan.installmentsPct > 0 ? plan.installmentsMonths : 0
  return {
    listPrice,
    discount,
    finalPrice,
    downPayment,
    installmentsTotal,
    months,
    monthly: months > 0 ? Math.round(installmentsTotal / months) : 0,
    onDelivery: finalPrice - downPayment - installmentsTotal,
  }
}
