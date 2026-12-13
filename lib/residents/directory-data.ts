import type { Localized } from './schema'

// Contenido estático del directorio. Los teléfonos son ficticios (55 0000 0000) y no marcan a ningún número real.

export type Contact = { id: string; name: Localized; role: Localized; phone: string; phoneLabel: string; hours: Localized }
export type RuleSection = { id: string; title: Localized; items: Localized[] }
export type ResidentDocument = { id: string; name: Localized; detail: Localized }

export const DEMO_PHONE_TEL = 'tel:+525500000000'
export const DEMO_PHONE_LABEL = '55 0000 0000'

const ALWAYS: Localized = { en: '24 hours, every day', es: '24 horas, todos los días' }

export const CONTACTS: Contact[] = [
  {
    id: 'admin',
    name: { en: 'Administration', es: 'Administración' },
    role: { en: 'Fees, bylaws and general requests', es: 'Cuotas, reglamento y trámites generales' },
    phone: DEMO_PHONE_TEL,
    phoneLabel: DEMO_PHONE_LABEL,
    hours: { en: 'Mon–Fri 9:00–18:00, Sat 9:00–13:00', es: 'Lun–Vie 9:00–18:00, Sáb 9:00–13:00' },
  },
  {
    id: 'concierge',
    name: { en: 'Reception and concierge', es: 'Recepción y concierge' },
    role: { en: 'Packages, visitors and keys', es: 'Paquetería, visitas y llaves' },
    phone: DEMO_PHONE_TEL,
    phoneLabel: DEMO_PHONE_LABEL,
    hours: ALWAYS,
  },
  {
    id: 'security',
    name: { en: 'Security', es: 'Seguridad' },
    role: { en: 'Access control and incident reports', es: 'Control de accesos y reporte de incidentes' },
    phone: DEMO_PHONE_TEL,
    phoneLabel: DEMO_PHONE_LABEL,
    hours: ALWAYS,
  },
  {
    id: 'maintenance',
    name: { en: 'Maintenance', es: 'Mantenimiento' },
    role: { en: 'Repairs in common areas and units', es: 'Reparaciones en áreas comunes y unidades' },
    phone: DEMO_PHONE_TEL,
    phoneLabel: DEMO_PHONE_LABEL,
    hours: { en: 'Mon–Sat 8:00–20:00, emergencies 24 h', es: 'Lun–Sáb 8:00–20:00, urgencias 24 h' },
  },
  {
    id: 'emergency',
    name: { en: 'Emergencies', es: 'Emergencias' },
    role: { en: 'Police, ambulance and fire (national line)', es: 'Policía, ambulancia y bomberos (línea nacional)' },
    phone: 'tel:911',
    phoneLabel: '911',
    hours: ALWAYS,
  },
  {
    id: 'civil-protection',
    name: { en: 'Civil protection', es: 'Protección civil' },
    role: { en: 'Evacuations, drills and risk reports', es: 'Evacuaciones, simulacros y reporte de riesgos' },
    phone: DEMO_PHONE_TEL,
    phoneLabel: DEMO_PHONE_LABEL,
    hours: ALWAYS,
  },
]

export const RULES: RuleSection[] = [
  {
    id: 'noise',
    title: { en: 'Quiet hours', es: 'Horarios de ruido' },
    items: [
      { en: 'Quiet hours are 22:00 to 8:00 every day.', es: 'El horario de silencio es de 22:00 a 8:00 todos los días.' },
      { en: 'Works and repairs: Mon–Fri 9:00–18:00 and Sat 9:00–13:00.', es: 'Obras y reparaciones: lun–vie 9:00–18:00 y sáb 9:00–13:00.' },
      { en: 'Parties in units must end by 23:00.', es: 'Las reuniones en las unidades terminan a las 23:00.' },
    ],
  },
  {
    id: 'pets',
    title: { en: 'Pets', es: 'Mascotas' },
    items: [
      { en: 'Up to two pets per unit; register them with the administration.', es: 'Hasta dos mascotas por unidad; regístralas en la administración.' },
      { en: 'Use a leash in common areas and clean up after your pet.', es: 'Usa correa en áreas comunes y recoge los desechos de tu mascota.' },
      { en: 'Pets are not allowed in the pool, spa or screening room.', es: 'No se admiten mascotas en la alberca, el spa ni la sala de proyección.' },
    ],
  },
  {
    id: 'moves',
    title: { en: 'Moves and deliveries of large items', es: 'Mudanzas y artículos grandes' },
    items: [
      { en: 'Book the service elevator at least 48 hours ahead through the administration.', es: 'Reserva el elevador de servicio con al menos 48 horas de anticipación en la administración.' },
      { en: 'Moves run Mon–Sat 9:00–17:00, with a limit of 3 hours.', es: 'Las mudanzas son de lun a sáb de 9:00 a 17:00, con un máximo de 3 horas.' },
      { en: 'A refundable deposit covers damage to common areas.', es: 'Un depósito reembolsable cubre posibles daños a áreas comunes.' },
    ],
  },
  {
    id: 'commonAreas',
    title: { en: 'Use of common areas', es: 'Uso de áreas comunes' },
    items: [
      { en: 'Book amenities from the portal and respect the rules of each area.', es: 'Reserva las áreas desde el portal y respeta las reglas de cada una.' },
      { en: 'Leave the area clean and report any damage to reception.', es: 'Deja el área limpia y reporta cualquier daño en recepción.' },
      { en: 'Residents answer for their guests.', es: 'Los residentes responden por sus invitados.' },
    ],
  },
  {
    id: 'parking',
    title: { en: 'Parking', es: 'Estacionamiento' },
    items: [
      { en: 'Each unit has assigned spaces; do not use another unit’s space.', es: 'Cada unidad tiene cajones asignados; no uses los de otra unidad.' },
      { en: 'Visitor parking is limited to 12 hours.', es: 'El estacionamiento de visitas se limita a 12 horas.' },
      { en: 'Register visitor plates through the Visitors section.', es: 'Registra las placas de tus visitas en la sección Visitas.' },
    ],
  },
  {
    id: 'waste',
    title: { en: 'Trash and recycling', es: 'Basura y reciclaje' },
    items: [
      { en: 'Separate organic, recyclable and general waste in the floor containers.', es: 'Separa orgánicos, reciclables y basura general en los contenedores de cada piso.' },
      { en: 'Take boxes flattened to the recycling room.', es: 'Lleva las cajas aplanadas al cuarto de reciclaje.' },
      { en: 'Bulky items need a request to the administration.', es: 'Los objetos voluminosos requieren solicitarse a la administración.' },
    ],
  },
]

/** Documentos simulados: no hay archivos reales, así que la interfaz no enlaza a nada. */
export const DOCUMENTS: ResidentDocument[] = [
  {
    id: 'bylaws',
    name: { en: 'Internal bylaws', es: 'Reglamento interno' },
    detail: { en: 'PDF · version 2026', es: 'PDF · versión 2026' },
  },
  {
    id: 'assembly',
    name: { en: 'Minutes of the last assembly', es: 'Acta de la última asamblea' },
    detail: { en: 'PDF · ordinary assembly', es: 'PDF · asamblea ordinaria' },
  },
  {
    id: 'insurance',
    name: { en: 'Building insurance policy', es: 'Póliza de seguro del edificio' },
    detail: { en: 'PDF · common areas coverage', es: 'PDF · cobertura de áreas comunes' },
  },
]
