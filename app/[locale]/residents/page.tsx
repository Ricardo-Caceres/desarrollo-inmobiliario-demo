import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import AccountCard from '@/components/residents/AccountCard'
import NextBooking from '@/components/residents/NextBooking'
import RecentNotices from '@/components/residents/RecentNotices'
import ServiceCards from '@/components/residents/ServiceCards'
import { hasLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'
import { fill } from '@/lib/i18n/fill'
import { DEMO_RESIDENT } from '@/lib/residents/data'
import { PORTAL_SECTIONS } from '@/lib/residents/sections'
import { buildAlternates, robotsFor } from '@/lib/seo'

const PATH = '/residents'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(locale)) return {}
  const { home } = getDictionary(locale).residents
  return {
    title: home.metaTitle,
    description: home.metaDescription,
    alternates: buildAlternates(PATH, locale),
    robots: robotsFor(PATH),
  }
}

export default async function ResidentsHomePage({ params }: Props) {
  const { locale } = await params
  if (!hasLocale(locale)) notFound()
  const r = getDictionary(locale).residents
  const modules = PORTAL_SECTIONS.filter((s) => s.id !== 'home')

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 md:py-16">
      <h1 className="font-display text-4xl md:text-6xl">{fill(r.home.greeting, { name: DEMO_RESIDENT.name.split(' ')[0] })}</h1>
      <p className="mt-3 text-muted">{r.home.intro}</p>
      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <NextBooking locale={locale} dict={r} />
        <AccountCard locale={locale} dict={r} />
        <div className="lg:col-span-2">
          <ServiceCards locale={locale} dict={r} />
        </div>
        <div className="lg:col-span-2">
          <RecentNotices locale={locale} dict={r} />
        </div>
      </div>
      <h2 className="mt-14 font-display text-3xl">{r.home.modulesTitle}</h2>
      <ul className="mt-6 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
        {modules.map((s) => {
          const m = r.modules[s.id as keyof typeof r.modules]
          return (
            <li key={s.id} className="bg-black">
              <Link href={`/${locale}/residents${s.path}`} className="block h-full p-6 hover:bg-surface md:p-8">
                <h3 className="font-display text-2xl text-accent">{m.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{m.body}</p>
                <span className="mt-4 inline-block text-xs uppercase tracking-[0.15em]">{r.home.open} →</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
