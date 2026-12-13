import type { Localized } from './schema'

export type Package = {
  id: string
  carrier: string
  /** Últimos dígitos de la guía, para reconocerlo. */
  trackingHint: string
  /** ISO 8601. */
  receivedAt: string
  location: Localized
  status: 'waiting' | 'pickedUp'
  /** ISO 8601; solo los paquetes de ejemplo ya recogidos lo traen. */
  pickedUpAt?: string
}

/** Marca como recogidos los paquetes cuyo id guardó el residente. */
export function resolvePackages(seed: Package[], pickedUpIds: string[]): Package[] {
  const picked = new Set(pickedUpIds)
  return seed.map((p) => (picked.has(p.id) ? { ...p, status: 'pickedUp' as const } : p))
}

/** Esperando primero; en cada grupo, el más reciente arriba. */
export function sortPackages(list: Package[]): Package[] {
  const rank = (p: Package) => (p.status === 'waiting' ? 0 : 1)
  return [...list].sort((a, b) => rank(a) - rank(b) || b.receivedAt.localeCompare(a.receivedAt) || a.id.localeCompare(b.id))
}

export const pendingPackages = (list: Package[]): number => list.filter((p) => p.status === 'waiting').length
