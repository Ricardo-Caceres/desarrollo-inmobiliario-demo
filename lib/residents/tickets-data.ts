import type { Ticket } from './schema'

// Misma convención que seedState: nada se persiste y todo es relativo a `now`.
// Solo se guardan (en state.tickets) si el residente los modifica.

const ago = (now: Date, hours: number): string => new Date(now.getTime() - hours * 3_600_000).toISOString()

/** Dos reportes previos: uno resuelto (se puede calificar) y uno en proceso. */
export function seedTickets(now: Date): Ticket[] {
  return [
    {
      id: 'seed-ticket-1',
      folio: 'MNT-0001',
      category: 'plumbing',
      location: 'unit',
      title: 'Leak under the bathroom sink',
      description: 'Water drips from the trap under the sink and leaves the cabinet wet.',
      priority: 'high',
      status: 'resolved',
      createdAt: ago(now, 120),
      history: [
        { status: 'open', at: ago(now, 120) },
        {
          status: 'inProgress',
          at: ago(now, 110),
          note: { en: 'A plumber visits tomorrow morning.', es: 'Un plomero te visita mañana por la mañana.' },
        },
        {
          status: 'resolved',
          at: ago(now, 70),
          note: { en: 'Trap replaced and leak tested.', es: 'Se cambió el sifón y se probó que no haya fugas.' },
        },
      ],
    },
    {
      id: 'seed-ticket-2',
      folio: 'MNT-0002',
      category: 'electrical',
      location: 'commonArea',
      title: 'Hallway light out on floor 10',
      description: 'The light by the elevator on floor 10 flickers and stays off.',
      priority: 'normal',
      status: 'inProgress',
      createdAt: ago(now, 30),
      history: [
        { status: 'open', at: ago(now, 30) },
        {
          status: 'inProgress',
          at: ago(now, 20),
          note: { en: 'The replacement part arrives tomorrow.', es: 'La refacción llega mañana.' },
        },
      ],
    },
  ]
}
