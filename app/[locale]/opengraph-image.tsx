import { ImageResponse } from 'next/og'
import { hasLocale, locales } from '@/i18n/config'
import { getDictionary } from '@/i18n/get-dictionary'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const alt = 'Orvale — fictional real estate demo / demo inmobiliaria ficticia'

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

const GOLD = '#e8c26a'

// Imagen para redes sociales; todas las páginas del idioma la heredan.
export default async function OpenGraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params
  const dict = getDictionary(hasLocale(raw) ? raw : 'en')
  const towers = [
    { x: 760, w: 70, h: 210 },
    { x: 845, w: 90, h: 330 },
    { x: 950, w: 60, h: 160 },
    { x: 1025, w: 80, h: 250 },
  ]

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#000', color: '#fff', padding: 80, position: 'relative' }}>
        {towers.map((t) => (
          <div
            key={t.x}
            style={{ position: 'absolute', left: t.x, bottom: 110, width: t.w, height: t.h, border: `2px solid ${GOLD}`, opacity: 0.6 }}
          />
        ))}
        <div style={{ position: 'absolute', left: 700, right: 80, bottom: 110, height: 2, background: GOLD }} />
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: 620 }}>
          <div style={{ display: 'flex', alignSelf: 'flex-start', background: GOLD, color: '#000', fontSize: 24, padding: '8px 18px' }}>
            {dict.demoBanner.label}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 88, lineHeight: 1.05 }}>{dict.meta.siteName}</div>
            <div style={{ fontSize: 32, color: GOLD, marginTop: 24 }}>Lumarel Tulum · Obsidia Polanco</div>
          </div>
          <div style={{ fontSize: 20, color: '#a3a3a3', maxWidth: 540 }}>{dict.footer.disclaimer}</div>
        </div>
      </div>
    ),
    size,
  )
}
