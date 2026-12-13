import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import PaymentsView from '@/components/residents/PaymentsView'
import ResetDemoButton from '@/components/residents/ResetDemoButton'
import { hasLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'
import { buildAlternates, robotsFor } from '@/lib/seo'

const PATH = '/residents/payments'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(locale)) return {}
  const { payments } = getDictionary(locale).residents
  return {
    title: payments.metaTitle,
    description: payments.metaDescription,
    alternates: buildAlternates(PATH, locale),
    robots: robotsFor(PATH),
  }
}

export default async function PaymentsPage({ params }: Props) {
  const { locale } = await params
  if (!hasLocale(locale)) notFound()
  const r = getDictionary(locale).residents

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 md:py-16">
      <div className="print:hidden">
        <h1 className="font-display text-4xl md:text-6xl">{r.payments.title}</h1>
        <p className="mt-3 max-w-2xl text-muted">{r.payments.intro}</p>
        <p className="mt-3 max-w-2xl border-l-2 border-accent pl-3 text-sm text-muted">{r.payments.demoNote}</p>
      </div>
      <PaymentsView locale={locale} dict={r} />
      <div className="mt-12 print:hidden">
        <ResetDemoButton label={r.bookings.resetDemo} note={r.payments.resetNote} />
      </div>
    </div>
  )
}
