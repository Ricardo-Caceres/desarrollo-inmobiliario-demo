import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import AccountCard from '@/components/residents/AccountCard'
import NextBooking from '@/components/residents/NextBooking'
import RecentNotices from '@/components/residents/RecentNotices'
import SectionIcon from '@/components/residents/SectionIcon'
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
    <div className="mx-auto max-w-6xl px-6 py-8 md:py-16">
      <h1 className="font-display text-4xl md:text-6xl">{fill(r.home.greeting, { name: DEMO_RESIDENT.name.split(' ')[0] })}</h1>
      <p className="mt-3 text-muted">{r.home.intro}</p>
      {/* En móvil la cabecera del portal es compacta: el aviso de demo se muestra aquí. */}
      <p className="mt-4 border-l-2 border-accent pl-3 text-xs leading-relaxed text-muted md:hidden">{r.portal.previewNote}</p>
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
      <ul className="mt-6 grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-3">
        {modules.map((s) => {
          const m = r.modules[s.id as keyof typeof r.modules]
          return (
            <li key={s.id} className="bg-black">
              <Link href={`/${locale}/residents${s.path}`} className="block h-full p-4 hover:bg-surface sm:p-6 md:p-8">
                <SectionIcon id={s.id} className="h-7 w-7 text-accent" />
                <h3 className="mt-3 font-display text-xl text-accent sm:text-2xl">{m.title}</h3>
                <p className="mt-2 hidden text-sm leading-relaxed text-muted sm:block">{m.body}</p>
                <span className="mt-4 hidden text-xs uppercase tracking-[0.15em] sm:inline-block">{r.home.open} →</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
