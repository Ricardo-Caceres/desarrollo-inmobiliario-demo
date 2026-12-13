import type { Package } from './packages'

// Misma convención que seedState: nada se persiste y todo es relativo a `now`.

const RECEPTION = { en: 'Reception', es: 'Recepción' }
const LOCKERS = { en: 'Lockers', es: 'Lockers' }

const ago = (now: Date, hours: number): string => new Date(now.getTime() - hours * 3_600_000).toISOString()

/** Dos paquetes esperando y tres ya recogidos. */
export function seedPackages(now: Date): Package[] {
  return [
    { id: 'seed-pkg-1', carrier: 'Amazon', trackingHint: '4821', receivedAt: ago(now, 3), location: RECEPTION, status: 'waiting' },
    { id: 'seed-pkg-2', carrier: 'DHL', trackingHint: '9057', receivedAt: ago(now, 26), location: LOCKERS, status: 'waiting' },
    {
      id: 'seed-pkg-3',
      carrier: 'Mercado Libre',
      trackingHint: '3310',
      receivedAt: ago(now, 100),
      location: RECEPTION,
      status: 'pickedUp',
      pickedUpAt: ago(now, 90),
    },
    {
      id: 'seed-pkg-4',
      carrier: 'FedEx',
      trackingHint: '7742',
      receivedAt: ago(now, 170),
      location: LOCKERS,
      status: 'pickedUp',
      pickedUpAt: ago(now, 160),
    },
    {
      id: 'seed-pkg-5',
      carrier: 'Estafeta',
      trackingHint: '1286',
      receivedAt: ago(now, 300),
      location: RECEPTION,
      status: 'pickedUp',
      pickedUpAt: ago(now, 290),
    },
  ]
}
