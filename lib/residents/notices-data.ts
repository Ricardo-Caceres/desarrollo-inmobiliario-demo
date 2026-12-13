import type { Notice } from './schema'

// Misma convención que seedState: nada se persiste, así la demo nunca caduca.

/** Instante local `dayOffset` días después de `now`, a la hora indicada (decimal: 9.5 = 09:30). */
function at(now: Date, dayOffset: number, hour: number): string {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, Math.floor(hour), Math.round((hour % 1) * 60))
  return date.toISOString()
}

/** Avisos de ejemplo de Obsidia Polanco con fechas relativas a `now`. */
export function seedNotices(now: Date): Notice[] {
  return [
    {
      id: 'seed-notice-1',
      source: 'admin',
      category: 'water',
      priority: 'urgent',
      title: { en: 'Scheduled water outage', es: 'Corte de agua programado' },
      body: {
        en: 'The city utility will repair the main line. There will be no water in the whole building. Fill your tanks ahead of time; the pool and spa stay closed during the outage.',
        es: 'La compañía de agua reparará la línea principal y no habrá suministro en todo el edificio. Llena tus tinacos con anticipación; la alberca y el spa permanecen cerrados durante el corte.',
      },
      publishedAt: at(now, 0, 8),
      startsAt: at(now, 2, 22),
      endsAt: at(now, 3, 6),
    },
    {
      id: 'seed-notice-2',
      source: 'admin',
      category: 'assembly',
      priority: 'normal',
      title: { en: 'Ordinary owners’ assembly', es: 'Asamblea ordinaria de condóminos' },
      body: {
        en: 'Agenda: 1) Attendance and quorum. 2) Annual accounts report. 3) 2027 budget and maintenance fee. 4) Elevator modernization proposal. 5) Any other business. Bring your ID; proxies need a signed letter.',
        es: 'Orden del día: 1) Lista de asistencia y quórum. 2) Informe de cuentas del año. 3) Presupuesto 2027 y cuota de mantenimiento. 4) Propuesta de modernización de elevadores. 5) Asuntos generales. Lleva tu identificación; los apoderados necesitan carta firmada.',
      },
      publishedAt: at(now, -2, 10),
      startsAt: at(now, 9, 19),
      endsAt: at(now, 9, 21),
      pinned: true,
    },
    {
      id: 'seed-notice-3',
      source: 'admin',
      category: 'maintenance',
      priority: 'normal',
      title: { en: 'Elevator maintenance', es: 'Mantenimiento de elevadores' },
      body: {
        en: 'We will service the elevators one at a time. Two of the three will stay in service at all times; expect longer waits at peak hours.',
        es: 'Daremos servicio a los elevadores de uno en uno. Siempre habrá dos de tres en operación; espera más tiempo de espera en horas pico.',
      },
      publishedAt: at(now, -1, 12),
      startsAt: at(now, 3, 10),
      endsAt: at(now, 4, 16),
    },
    {
      id: 'seed-notice-4',
      source: 'admin',
      category: 'security',
      priority: 'normal',
      title: { en: 'Civil protection drill', es: 'Simulacro de protección civil' },
      body: {
        en: 'We will run the annual evacuation drill. The alarm will sound; walk calmly to the stairs and meet at the ground-floor garden. Do not use the elevators.',
        es: 'Realizaremos el simulacro anual de evacuación. Sonará la alarma; baja con calma por las escaleras y reúnete en el jardín de planta baja. No uses los elevadores.',
      },
      publishedAt: at(now, -3, 9),
      startsAt: at(now, 6, 11),
      endsAt: at(now, 6, 12),
    },
    {
      id: 'seed-notice-5',
      source: 'admin',
      category: 'maintenance',
      priority: 'normal',
      title: { en: 'Pest control in common areas', es: 'Fumigación en áreas comunes' },
      body: {
        en: 'We will fumigate corridors, parking and trash rooms with a pet-safe product. Keep your pets away from common areas for two hours afterwards.',
        es: 'Fumigaremos pasillos, estacionamiento y cuartos de basura con un producto seguro para mascotas. Mantén a tus mascotas fuera de las áreas comunes dos horas después.',
      },
      publishedAt: at(now, -4, 11),
      startsAt: at(now, 4, 9),
      endsAt: at(now, 4, 13),
    },
    {
      id: 'seed-notice-6',
      source: 'neighbor',
      category: 'lostFound',
      priority: 'normal',
      title: { en: 'Lost: set of keys with a blue tag', es: 'Extravío: llaves con etiqueta azul' },
      body: {
        en: 'I lost a set of keys with a blue tag between the lobby and the parking level. If you find them, please leave them at the front desk. Thank you!',
        es: 'Perdí un juego de llaves con etiqueta azul entre el lobby y el estacionamiento. Si las encuentras, por favor déjalas en recepción. ¡Gracias!',
      },
      authorId: 'res-t1203',
      authorLabel: 'T-1203',
      publishedAt: at(now, -1, 18),
    },
    {
      id: 'seed-notice-7',
      source: 'neighbor',
      category: 'event',
      priority: 'normal',
      title: { en: 'Neighbors’ get-together at the sky garden', es: 'Convivio de vecinos en el jardín en las alturas' },
      body: {
        en: 'I booked the sky garden and everyone is welcome. Bring a dish or a drink to share; the grill will be on.',
        es: 'Reservé el jardín en las alturas y todos están invitados. Lleva un platillo o una bebida para compartir; el asador estará encendido.',
      },
      authorId: 'res-t0805',
      authorLabel: 'T-805',
      publishedAt: at(now, -5, 20),
      startsAt: at(now, 5, 17),
      endsAt: at(now, 5, 20),
    },
    {
      id: 'seed-notice-8',
      source: 'admin',
      category: 'general',
      priority: 'normal',
      title: { en: 'Reminder: pet policy', es: 'Recordatorio: reglamento de mascotas' },
      body: {
        en: 'Pets must use a leash in all common areas, owners must pick up after them, and pets are not allowed in the pool, spa or screening room.',
        es: 'Las mascotas deben ir con correa en todas las áreas comunes, los dueños recogen sus desechos y no se admiten mascotas en la alberca, el spa ni la sala de proyección.',
      },
      publishedAt: at(now, -8, 9),
    },
  ]
}
