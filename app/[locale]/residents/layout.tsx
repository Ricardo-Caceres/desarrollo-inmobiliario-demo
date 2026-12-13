import { notFound } from 'next/navigation'
import PortalNav from '@/components/residents/PortalNav'
import PortalProvider from '@/components/residents/PortalProvider'
import { hasLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'
import { getContentRepository } from '@/lib/content'
import { DEMO_RESIDENT } from '@/lib/residents/data'
import { PORTAL_SECTIONS } from '@/lib/residents/sections'

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> }

export default async function ResidentsLayout({ children, params }: Props) {
  const { locale } = await params
  if (!hasLocale(locale)) notFound()
  const { residents: r } = getDictionary(locale)
  const development = await getContentRepository().getDevelopment(DEMO_RESIDENT.development)
  const base = `/${locale}/residents`
  const items = PORTAL_SECTIONS.map((s) => ({ id: s.id, label: r.nav[s.id], href: `${base}${s.path}` }))

  return (
    <>
      <section className="border-b border-line bg-surface print:hidden">
        <div className="mx-auto max-w-6xl px-6 py-8">
          <p className="text-xs uppercase tracking-[0.25em] text-accent">{r.portal.eyebrow}</p>
          <p className="mt-2 font-display text-3xl">{DEMO_RESIDENT.name}</p>
          <p className="mt-1 text-sm text-muted">
            {r.portal.unit} {DEMO_RESIDENT.unit} · {r.portal.building} {development?.name ?? DEMO_RESIDENT.development}
          </p>
          <p className="mt-4 max-w-2xl text-xs leading-relaxed text-muted">{r.portal.previewNote}</p>
        </div>
      </section>
      <PortalProvider>
        <PortalNav label={r.nav.label} items={items} unreadLabel={r.notices.unreadBadge} pendingLabel={r.packages.pendingBadge} />
        {children}
      </PortalProvider>
    </>
  )
}
