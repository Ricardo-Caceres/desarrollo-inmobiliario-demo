import Link from 'next/link'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { PORTFOLIO_URL, REPO_URL } from '@/lib/site'

type Props = { locale: Locale; dict: Dictionary['footer']; aboutLabel: string }

export default function SiteFooter({ locale, dict, aboutLabel }: Props) {
  const linkClass = 'underline underline-offset-2 hover:text-accent'

  return (
    <footer data-site-chrome className="border-t border-line print:hidden">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-8 text-sm text-muted">
        <p>{dict.disclaimer}</p>
        <p className="flex flex-wrap gap-x-4 gap-y-2">
          <Link className={linkClass} href={`/${locale}/about-this-demo`}>
            {aboutLabel}
          </Link>
          <a className={linkClass} href={PORTFOLIO_URL} target="_blank" rel="noopener noreferrer">
            {dict.portfolio}
          </a>
          <a className={linkClass} href={REPO_URL} target="_blank" rel="noopener noreferrer">
            {dict.repo}
          </a>
        </p>
      </div>
    </footer>
  )
}
