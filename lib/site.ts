export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://desarrollo-inmobiliario-demo.vercel.app'
).replace(/\/$/, '')

export const PORTFOLIO_URL = 'https://rick-caceres.vercel.app'
export const CAL_URL = 'https://cal.com/ricardo-caceres-62hm5z/15min'
export const REPO_URL = 'https://github.com/Ricardo-Caceres/desarrollo-inmobiliario-demo'

/** Página de contacto del portafolio en el idioma de la demo. */
export function portfolioContactUrl(locale: string): string {
  return `${PORTFOLIO_URL}${locale === 'es' ? '/es' : ''}/contact`
}
