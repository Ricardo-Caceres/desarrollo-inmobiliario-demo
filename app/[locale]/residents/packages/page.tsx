import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import PackageList from '@/components/residents/PackageList'
import ResetDemoButton from '@/components/residents/ResetDemoButton'
import { hasLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'
import { buildAlternates, robotsFor } from '@/lib/seo'

const PATH = '/residents/packages'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(locale)) return {}
  const { packages } = getDictionary(locale).residents
  return {
    title: packages.metaTitle,
    description: packages.metaDescription,
    alternates: buildAlternates(PATH, locale),
    robots: robotsFor(PATH),
  }
}

export default async function PackagesPage({ params }: Props) {
  const { locale } = await params
  if (!hasLocale(locale)) notFound()
  const r = getDictionary(locale).residents

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 md:py-16">
      <h1 className="font-display text-4xl md:text-6xl">{r.packages.title}</h1>
      <p className="mt-3 max-w-2xl text-muted">{r.packages.intro}</p>
      <div className="mt-10">
        <PackageList locale={locale} dict={r} />
        <div className="mt-12">
          <ResetDemoButton label={r.bookings.resetDemo} note={r.packages.resetNote} />
        </div>
      </div>
    </div>
  )
}
