import type { MetadataRoute } from 'next'
import { sitemapEntries } from '@/lib/seo'

// Solo rutas indexables: desarrollos y unidades llevan noindex por ser datos de demo con precios.
export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries()
}
