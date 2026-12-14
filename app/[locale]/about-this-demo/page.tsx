import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import PhoneFrame from '@/components/PhoneFrame'
import SectionHeading from '@/components/SectionHeading'
import { hasLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'
import { buildAlternates, robotsFor } from '@/lib/seo'
import { CAL_URL, portfolioContactUrl, REPO_URL } from '@/lib/site'

const PATH = '/about-this-demo'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(locale)) return {}
  const { about } = getDictionary(locale)
  return {
    title: about.metaTitle,
    description: about.metaDescription,
    alternates: buildAlternates(PATH, locale),
    robots: robotsFor(PATH),
  }
}

export default async function AboutThisDemoPage({ params }: Props) {
  const { locale } = await params
  if (!hasLocale(locale)) notFound()
  const { about: a } = getDictionary(locale)
  const section = 'mx-auto max-w-6xl px-6 py-16 md:py-24'

  return (
    <>
      <section className="border-b border-line">
        <div className={`${section} md:py-32`}>
          <p className="text-xs uppercase tracking-[0.25em] text-accent">{a.eyebrow}</p>
          <h1 className="mt-4 max-w-3xl font-display text-5xl leading-[1.05] md:text-7xl">{a.title}</h1>
          <p className="mt-8 max-w-2xl text-lg leading-relaxed text-muted">{a.intro}</p>
          <Link
            href={`/${locale}#developments`}
            className="mt-10 inline-block bg-accent-strong px-8 py-4 text-xs font-medium uppercase tracking-[0.2em] text-black transition-colors hover:bg-accent"
          >
            {a.explore}
          </Link>
        </div>
      </section>

      <section className={section}>
        <SectionHeading title={a.featuresTitle} />
        <ul className="mt-12 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(a.features).map(([key, f]) => (
            <li key={key} className="bg-black p-6 md:p-8">
              <h3 className="font-display text-2xl text-accent">{f.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">{f.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t border-line bg-surface">
        <div className={`${section} grid items-center gap-12 md:grid-cols-2 md:gap-16`}>
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-accent">{a.portal.eyebrow}</p>
            <h2 className="mt-4 font-display text-4xl leading-tight md:text-5xl">{a.portal.title}</h2>
            <p className="mt-6 text-lg leading-relaxed text-muted">{a.portal.body}</p>
            <ul className="mt-8 flex flex-col gap-3 text-sm leading-relaxed">
              {Object.entries(a.portal.highlights).map(([key, text]) => (
                <li key={key} className="flex gap-3">
                  <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 bg-accent" />
                  {text}
                </li>
              ))}
            </ul>
            <Link
              href={`/${locale}/residents`}
              className="mt-10 inline-block bg-accent-strong px-8 py-4 text-xs font-medium uppercase tracking-[0.2em] text-black transition-colors hover:bg-accent"
            >
              {a.portal.open}
            </Link>
          </div>
          <figure className="min-w-0">
            <PhoneFrame
              src={`/${locale}/residents`}
              title={a.portal.frameTitle}
              notifications={[a.portal.notifications.booking, a.portal.notifications.package]}
            />
            <figcaption className="mt-10 text-center text-xs text-muted">{a.portal.frameNote}</figcaption>
          </figure>
        </div>
      </section>

      <section className="border-t border-line">
        <div className={`${section} grid gap-8 md:grid-cols-2 md:gap-16`}>
          <SectionHeading title={a.stackTitle} />
          <div>
            <p className="text-lg leading-relaxed text-muted">{a.stack}</p>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-block text-sm text-accent underline-offset-4 hover:underline"
            >
              {a.repo} <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-surface">
        <div className={`${section} text-center`}>
          <h2 className="font-display text-4xl md:text-5xl">{a.ctaTitle}</h2>
          <p className="mx-auto mt-4 max-w-xl text-muted">{a.ctaBody}</p>
          <div className="mt-10 flex flex-wrap justify-center gap-3 text-sm">
            <a
              href={portfolioContactUrl(locale)}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-accent-strong px-6 py-3 font-medium text-black hover:bg-accent"
            >
              {a.ctaContact}
            </a>
            <a
              href={CAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="border border-accent-strong px-6 py-3 text-accent hover:bg-accent-strong hover:text-black"
            >
              {a.ctaBook}
            </a>
          </div>
        </div>
      </section>
    </>
  )
}
