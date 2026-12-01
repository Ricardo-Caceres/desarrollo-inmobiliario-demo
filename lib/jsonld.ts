import type { Locale } from '@/i18n/config'
import { availableUnits, localize, priceRange } from '@/lib/content/queries'
import type { Developer, Development, Unit, UnitType } from '@/lib/content/schema'

// Datos estructurados schema.org. Las ofertas (precios) solo van en páginas con noindex.

const CONTEXT = 'https://schema.org'

export function organizationJsonLd(developer: Developer, locale: Locale, url: string) {
  return {
    '@context': CONTEXT,
    '@type': 'Organization',
    name: developer.name,
    url,
    description: `${localize(developer.about, locale)} (demo)`,
  }
}

export function developmentJsonLd(dev: Development, locale: Locale, { url, cityName }: { url: string; cityName: string }) {
  const id = `${url}#complex`
  const range = priceRange(dev)
  const available = availableUnits(dev).length
  return {
    '@context': CONTEXT,
    '@graph': [
      {
        '@type': 'ApartmentComplex',
        '@id': id,
        name: dev.name,
        url,
        description: localize(dev.description, locale),
        address: {
          '@type': 'PostalAddress',
          streetAddress: localize(dev.address, locale),
          addressLocality: cityName,
          addressCountry: 'MX',
        },
        geo: { '@type': 'GeoCoordinates', latitude: dev.location.lat, longitude: dev.location.lng },
        numberOfAccommodationUnits: dev.units.length,
        numberOfAvailableAccommodationUnits: available,
        amenityFeature: dev.amenities.map((a) => ({
          '@type': 'LocationFeatureSpecification',
          name: localize(a.label, locale),
          value: true,
        })),
      },
      ...(range
        ? [
            {
              '@type': 'AggregateOffer',
              priceCurrency: dev.currency,
              lowPrice: range.min,
              highPrice: range.max,
              offerCount: available,
              itemOffered: { '@id': id },
            },
          ]
        : []),
    ],
  }
}

const availability: Record<Unit['status'], string> = {
  available: `${CONTEXT}/InStock`,
  reserved: `${CONTEXT}/LimitedAvailability`,
  sold: `${CONTEXT}/SoldOut`,
}

type UnitParams = { dev: Development; unit: Unit; type: UnitType; locale: Locale; url: string }

export function unitJsonLd({ dev, unit, type, locale, url }: UnitParams) {
  return {
    '@context': CONTEXT,
    '@type': 'Offer',
    url,
    price: unit.price,
    priceCurrency: dev.currency,
    availability: availability[unit.status],
    itemOffered: {
      '@type': 'Apartment',
      name: `${unit.id} · ${localize(type.name, locale)}`,
      numberOfBedrooms: type.bedrooms,
      numberOfBathroomsTotal: type.bathrooms,
      floorSize: { '@type': 'QuantitativeValue', value: type.interiorM2, unitCode: 'MTK' },
      floorLevel: String(unit.floor),
      containedInPlace: { '@type': 'ApartmentComplex', name: dev.name },
    },
  }
}

/** JSON para <script type="application/ld+json">; escapa < para que el contenido no pueda cerrar la etiqueta. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}
