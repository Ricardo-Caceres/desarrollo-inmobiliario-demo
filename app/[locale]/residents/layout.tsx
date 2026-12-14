import { notFound } from 'next/navigation'
import PortalNav from '@/components/residents/PortalNav'
import PortalProvider from '@/components/residents/PortalProvider'
import PortalTabBar from '@/components/residents/PortalTabBar'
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
  const initials = DEMO_RESIDENT.name
    .split(' ')
    .map((word) => word[0])
    .join('')
  const { moreTitle, close, ...tabs } = r.tabs

  return (
    <>
      <section className="border-b border-line bg-surface print:hidden">
        {/* En móvil, una barra compacta como la de una app; en escritorio, la cabecera completa. */}
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-6 py-4 md:block md:py-8">
          <span
            aria-hidden
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-strong font-display text-lg text-black md:hidden"
          >
            {initials}
          </span>
          <div className="min-w-0">
            <p className="text-[0.65rem] uppercase tracking-[0.25em] text-accent md:text-xs">{r.portal.eyebrow}</p>
            <p className="truncate font-display text-xl md:mt-2 md:text-3xl">{DEMO_RESIDENT.name}</p>
            <p className="truncate text-xs text-muted md:mt-1 md:text-sm">
              {r.portal.unit} {DEMO_RESIDENT.unit} · {r.portal.building} {development?.name ?? DEMO_RESIDENT.development}
            </p>
          </div>
          <p className="mt-4 hidden max-w-2xl text-xs leading-relaxed text-muted md:block">{r.portal.previewNote}</p>
        </div>
      </section>
      <PortalProvider>
        <PortalNav label={r.nav.label} items={items} unreadLabel={r.notices.unreadBadge} pendingLabel={r.packages.pendingBadge} />
        {/* Espacio para la barra de pestañas fija en móvil. */}
        <div className="pb-24 md:pb-0">{children}</div>
        <PortalTabBar
          items={items}
          labels={{ nav: r.nav.label, tabs, moreTitle, close, unreadBadge: r.notices.unreadBadge, pendingBadge: r.packages.pendingBadge }}
        />
      </PortalProvider>
    </>
  )
}
