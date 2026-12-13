import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import NeighborNoticeForm from '@/components/residents/NeighborNoticeForm'
import NoticeBoard from '@/components/residents/NoticeBoard'
import ResetDemoButton from '@/components/residents/ResetDemoButton'
import { hasLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'
import { buildAlternates, robotsFor } from '@/lib/seo'

const PATH = '/residents/notices'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(locale)) return {}
  const { notices } = getDictionary(locale).residents
  return {
    title: notices.metaTitle,
    description: notices.metaDescription,
    alternates: buildAlternates(PATH, locale),
    robots: robotsFor(PATH),
  }
}

export default async function NoticesPage({ params }: Props) {
  const { locale } = await params
  if (!hasLocale(locale)) notFound()
  const r = getDictionary(locale).residents

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 md:py-16">
      <h1 className="font-display text-4xl md:text-6xl">{r.notices.title}</h1>
      <p className="mt-3 max-w-2xl text-muted">{r.notices.intro}</p>
      <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <NoticeBoard locale={locale} dict={r} />
        <aside className="flex flex-col gap-8">
          <NeighborNoticeForm dict={r.notices} />
          <ResetDemoButton label={r.bookings.resetDemo} note={r.notices.resetNote} />
        </aside>
      </div>
    </div>
  )
}
