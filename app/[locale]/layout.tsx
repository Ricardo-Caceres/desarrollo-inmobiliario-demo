import type { Metadata } from 'next'
import { Cormorant_Garamond, Inter } from 'next/font/google'
import { notFound } from 'next/navigation'
import DemoBanner from '@/components/DemoBanner'
import SiteFooter from '@/components/SiteFooter'
import SiteHeader from '@/components/SiteHeader'
import { hasLocale, locales, toIntlLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'
import { buildAlternates } from '@/lib/seo'
import { SITE_URL } from '@/lib/site'
import '@/styles/globals.css'

const display = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '600'],
  variable: '--font-cormorant',
  display: 'optional',
})
const sans = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'optional' })

// Dentro de un iframe (el marco de celular de «Sobre esta demo») la página se muestra como app:
// se marca antes de pintar para que el banner, el menú y el footer no lleguen a verse.
const EMBED_SCRIPT = "try{if(window.self!==window.top)document.documentElement.dataset.embedded=''}catch(e){document.documentElement.dataset.embedded=''}"

export const dynamicParams = false

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(locale)) return {}
  const dict = getDictionary(locale)
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: dict.meta.siteName, template: '%s · Orvale (demo)' },
    description: dict.meta.description,
    alternates: buildAlternates('/', locale),
    openGraph: {
      type: 'website',
      locale: toIntlLocale(locale).replace('-', '_'),
      siteName: dict.meta.siteName,
      description: dict.meta.description,
    },
    twitter: { card: 'summary_large_image', description: dict.meta.description },
  }
}

export default async function RootLayout({ children, params }: Props) {
  const { locale } = await params
  if (!hasLocale(locale)) notFound()
  const dict = getDictionary(locale)

  return (
    // suppressHydrationWarning: EMBED_SCRIPT añade data-embedded a <html> antes de hidratar.
    <html lang={locale} className={`${display.variable} ${sans.variable}`} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col bg-black font-sans text-white">
        <script dangerouslySetInnerHTML={{ __html: EMBED_SCRIPT }} />
        <DemoBanner locale={locale} dict={dict.demoBanner} />
        <SiteHeader locale={locale} dict={dict} />
        <main className="flex-1">{children}</main>
        <SiteFooter locale={locale} dict={dict.footer} aboutLabel={dict.nav.aboutDemo} />
      </body>
    </html>
  )
}
