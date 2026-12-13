import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Directory from '@/components/residents/Directory'
import { hasLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'
import { buildAlternates, robotsFor } from '@/lib/seo'

const PATH = '/residents/directory'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(locale)) return {}
  const { directory } = getDictionary(locale).residents
  return {
    title: directory.metaTitle,
    description: directory.metaDescription,
    alternates: buildAlternates(PATH, locale),
    robots: robotsFor(PATH),
  }
}

export default async function DirectoryPage({ params }: Props) {
  const { locale } = await params
  if (!hasLocale(locale)) notFound()
  const r = getDictionary(locale).residents

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 md:py-16">
      <h1 className="font-display text-4xl md:text-6xl">{r.directory.title}</h1>
      <p className="mt-3 max-w-2xl text-muted">{r.directory.intro}</p>
      <div className="mt-10">
        <Directory locale={locale} dict={r.directory} />
      </div>
    </div>
  )
}
