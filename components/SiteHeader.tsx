import Link from 'next/link'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import LangSwitch from './LangSwitch'

type Props = { locale: Locale; dict: Dictionary }

export default function SiteHeader({ locale, dict }: Props) {
  return (
    <header data-site-chrome className="border-b border-line print:hidden">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-5">
        <Link href={`/${locale}`} className="font-display text-2xl tracking-wide">
          Orvale
        </Link>
        <div className="flex items-center gap-4 sm:gap-8">
          <Link href={`/${locale}#developments`} className="text-sm text-muted hover:text-white">
            {dict.nav.developments}
          </Link>
          <Link href={`/${locale}/residents`} className="text-sm text-muted hover:text-white">
            {dict.nav.residents}
          </Link>
          <Link href={`/${locale}/about-this-demo`} className="hidden text-sm text-muted hover:text-white sm:inline">
            {dict.nav.aboutDemo}
          </Link>
          <LangSwitch locale={locale} label={dict.nav.language} />
        </div>
      </div>
    </header>
  )
}
