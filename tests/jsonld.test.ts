import { describe, expect, it } from 'vitest'
import { localContent } from '@/lib/content/local'
import { developmentJsonLd, organizationJsonLd, serializeJsonLd, unitJsonLd } from '@/lib/jsonld'

const lumarel = localContent.developments[0]
const penthouse = lumarel.unitTypes.find((t) => t.id === 'penthouse')!
const unitOf = (status: string) => lumarel.units.find((u) => u.typeId === 'penthouse' && u.status === status)!

describe('organizationJsonLd', () => {
  it('describe a la desarrolladora y marca que es demo', () => {
    const ld = organizationJsonLd(localContent.developer, 'es', 'https://x.test/es')
    expect(ld).toMatchObject({ '@context': 'https://schema.org', '@type': 'Organization', name: 'Orvale Desarrollos', url: 'https://x.test/es' })
    expect(ld.description).toMatch(/demo/i)
  })
})

describe('developmentJsonLd', () => {
  const ld = developmentJsonLd(lumarel, 'en', { url: 'https://x.test/en/developments/lumarel-tulum', cityName: 'Tulum' })
  const [complex, offer] = ld['@graph']

  it('describe el conjunto con dirección, coordenadas y unidades', () => {
    expect(complex).toMatchObject({
      '@type': 'ApartmentComplex',
      '@id': 'https://x.test/en/developments/lumarel-tulum#complex',
      name: 'Lumarel Tulum',
      address: { '@type': 'PostalAddress', addressLocality: 'Tulum', addressCountry: 'MX' },
      geo: { '@type': 'GeoCoordinates', latitude: lumarel.location.lat, longitude: lumarel.location.lng },
      numberOfAccommodationUnits: 20,
      numberOfAvailableAccommodationUnits: lumarel.units.filter((u) => u.status === 'available').length,
    })
    expect(complex.amenityFeature).toHaveLength(lumarel.amenities.length)
  })

  it('agrega una AggregateOffer con el rango de precios disponibles', () => {
    expect(offer).toMatchObject({
      '@type': 'AggregateOffer',
      priceCurrency: 'USD',
      lowPrice: 210_000,
      offerCount: lumarel.units.filter((u) => u.status === 'available').length,
      itemOffered: { '@id': 'https://x.test/en/developments/lumarel-tulum#complex' },
    })
  })
})

describe('unitJsonLd', () => {
  it('una unidad disponible es un Offer InStock de un Apartment', () => {
    const unit = unitOf('available')
    const ld = unitJsonLd({ dev: lumarel, unit, type: penthouse, locale: 'es', url: 'https://x.test/u' })
    expect(ld).toMatchObject({
      '@type': 'Offer',
      price: unit.price,
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      itemOffered: {
        '@type': 'Apartment',
        numberOfBedrooms: 2,
        numberOfBathroomsTotal: 2,
        floorSize: { '@type': 'QuantitativeValue', value: 130, unitCode: 'MTK' },
        floorLevel: String(unit.floor),
        containedInPlace: { '@type': 'ApartmentComplex', name: 'Lumarel Tulum' },
      },
    })
  })

  it('apartada y vendida usan LimitedAvailability y SoldOut', () => {
    const run = (status: string) =>
      unitJsonLd({ dev: lumarel, unit: unitOf(status), type: penthouse, locale: 'en', url: 'u' }).availability
    expect(run('reserved')).toBe('https://schema.org/LimitedAvailability')
    expect(lumarel.units.some((u) => u.status === 'sold')).toBe(true)
    const sold = lumarel.units.find((u) => u.status === 'sold')!
    const type = lumarel.unitTypes.find((t) => t.id === sold.typeId)!
    expect(unitJsonLd({ dev: lumarel, unit: sold, type, locale: 'en', url: 'u' }).availability).toBe('https://schema.org/SoldOut')
  })
})

describe('serializeJsonLd', () => {
  it('escapa < para que no pueda cerrar la etiqueta script', () => {
    expect(serializeJsonLd({ name: '</script><b>' })).toBe('{"name":"\\u003c/script>\\u003cb>"}')
  })
})
