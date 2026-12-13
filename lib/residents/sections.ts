// Módulos del portal. Cada fase añade el suyo aquí (y su clave en dict.residents.nav y .modules).
export const PORTAL_SECTIONS = [
  { id: 'home', path: '' },
  { id: 'amenities', path: '/amenities' },
  { id: 'notices', path: '/notices' },
  { id: 'payments', path: '/payments' },
] as const

export type PortalSectionId = (typeof PORTAL_SECTIONS)[number]['id']
