// Módulos del portal. Cada fase añade el suyo aquí (y su clave en dict.residents.nav y .modules).
export const PORTAL_SECTIONS = [
  { id: 'home', path: '' },
  { id: 'amenities', path: '/amenities' },
  { id: 'notices', path: '/notices' },
  { id: 'payments', path: '/payments' },
  { id: 'services', path: '/services' },
  { id: 'visitors', path: '/visitors' },
  { id: 'packages', path: '/packages' },
  { id: 'directory', path: '/directory' },
] as const

// En móvil, estas van en la barra de pestañas inferior; el resto, en «Más».
export const TAB_BAR_SECTIONS = ['home', 'amenities', 'notices', 'payments'] as const

export type PortalSectionId = (typeof PORTAL_SECTIONS)[number]['id']
