import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import FloorPlan from '@/components/FloorPlan'
import FloorPlanViewer from '@/components/FloorPlanViewer'
import JsonLd from '@/components/JsonLd'
import LeadSection from '@/components/LeadSection'
import PaymentCalculator from '@/components/PaymentCalculator'
import { hasLocale, locales, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'
import { getContentRepository } from '@/lib/content'
import { floorLabel, floorPlanSrc } from '@/lib/content/labels'
import { formatDelivery, formatNumber, formatPrice, localize, unitType } from '@/lib/content/queries'
import { unitJsonLd } from '@/lib/jsonld'
import { buildAlternates, robotsFor } from '@/lib/seo'
import { findUnit } from '@/lib/units/filter'

export const dynamicParams = false

type Props = { params: Promise<{ locale: string; slug: string; unitId: string }> }

export async function generateStaticParams() {
  const developments = await getContentRepository().listDevelopments()
  return locales.flatMap((locale) =>
    developments.flatMap((d) => d.units.map((u) => ({ locale, slug: d.slug, unitId: u.id }))),
  )
}

async function load(locale: string, slug: string, unitId: string) {
  if (!hasLocale(locale)) return null
  const dev = await getContentRepository().getDevelopment(slug)
  const unit = dev && findUnit(dev, unitId)
  const type = dev && unit && unitType(dev, unit.typeId)
  return dev && unit && type ? { locale: locale as Locale, dev, unit, type } : null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug, unitId } = await params
  const data = await load(locale, slug, unitId)
  if (!data) return {}
  const path = `/developments/${slug}/units/${unitId}`
  return {
    title: `${unitId} · ${localize(data.type.name, data.locale)} · ${data.dev.name}`,
    description: `${localize(data.type.name, data.locale)}, ${data.dev.name} — demo`,
    alternates: buildAlternates(path, locale),
    robots: robotsFor(path),
  }
}

export default async function UnitPage({ params }: Props) {
  const { locale: rawLocale, slug, unitId } = await params
  const data = await load(rawLocale, slug, unitId)
  if (!data) notFound()
  const { locale, dev, unit, type } = data
  const dict = getDictionary(locale)
  const d = dict.development
  const u = dict.units

  const facts = [
    { label: u.type, value: localize(type.name, locale) },
    { label: u.level, value: floorLabel(unit.floor, dict) },
    { label: u.view, value: u.views[unit.view] },
    { label: d.bedrooms, value: formatNumber(type.bedrooms, locale) },
    { label: d.bathrooms, value: formatNumber(type.bathrooms, locale) },
    { label: d.interior, value: `${formatNumber(type.interiorM2, locale)} ${d.sqm}` },
    { label: d.terrace, value: `${formatNumber(type.terraceM2, locale)} ${d.sqm}` },
    { label: d.delivery, value: formatDelivery(dev.deliveryDate, locale) },
  ]
  const available = unit.status === 'available'

  return (
    <section className="mx-auto max-w-6xl px-6 py-16 md:py-24">
      <JsonLd
        data={unitJsonLd({
          dev,
          unit,
          type,
          locale,
          url: buildAlternates(`/developments/${dev.slug}/units/${unit.id}`, locale).canonical,
        })}
      />
      <Link
        href={`/${locale}/developments/${dev.slug}#availability`}
        className="text-sm text-accent underline-offset-4 hover:underline"
      >
        <span aria-hidden="true">← </span>
        {u.backToDevelopment}
      </Link>

      <div className="mt-8 flex flex-wrap items-end justify-between gap-6 border-b border-line pb-10">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-accent">{dev.name}</p>
          <h1 className="mt-4 font-display text-5xl leading-[1.05] md:text-7xl">
            {u.unit} {unit.id}
          </h1>
          <p className="mt-4 font-display text-2xl text-muted">{localize(type.name, locale)}</p>
        </div>
        <div className="sm:text-right">
          <p className={`text-xs uppercase tracking-[0.15em] ${available ? 'text-accent' : 'text-muted'}`}>
            {u.status[unit.status]}
          </p>
          <p className={`mt-2 font-display text-4xl tabular-nums ${available ? '' : 'text-muted line-through'}`}>
            {formatPrice(unit.price, dev.currency, locale)}
          </p>
        </div>
      </div>

      <div className="mt-12 grid gap-12 lg:grid-cols-[3fr_2fr]">
        <div className="flex flex-col gap-10">
          <FloorPlanViewer rooms={type.rooms} dict={{ units: u }}>
            <FloorPlan
              locale={locale}
              rooms={type.rooms}
              src={floorPlanSrc(dev.slug, type.id)}
              eager
              title={`${d.floorPlan}: ${localize(type.name, locale)}`}
              sqm={d.sqm}
            />
          </FloorPlanViewer>
          <dl className="grid grid-cols-2 gap-6 border-t border-line pt-8 sm:grid-cols-4">
            {facts.map((f) => (
              <div key={f.label}>
                <dt className="text-xs uppercase tracking-[0.15em] text-muted">{f.label}</dt>
                <dd className="mt-1 text-sm">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          {available ? (
            <Suspense>
              <PaymentCalculator
                locale={locale}
                price={unit.price}
                currency={dev.currency}
                plans={dev.paymentPlans}
                dict={{ units: u }}
              />
            </Suspense>
          ) : (
            <p className="border border-line bg-surface p-6 text-muted md:p-8">{u.unavailableNote}</p>
          )}
        </div>
      </div>

      <div id="contact" className="mt-16 border-t border-line pt-16 md:mt-24 md:pt-24">
        <Suspense>
          <LeadSection locale={locale} development={{ slug: dev.slug, name: dev.name }} unitId={unit.id} dict={dict} />
        </Suspense>
      </div>
    </section>
  )
}
