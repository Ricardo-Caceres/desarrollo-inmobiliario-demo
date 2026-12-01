import type { Development, Unit } from '@/lib/content/schema'

export type UnitFilters = { typeId?: string; onlyAvailable?: boolean }

export function filterUnits(units: Unit[], { typeId, onlyAvailable }: UnitFilters): Unit[] {
  return units.filter((u) => (!typeId || u.typeId === typeId) && (!onlyAvailable || u.status === 'available'))
}

/** Niveles de arriba hacia abajo (como se ve el edificio); dentro de cada uno, el orden de columna original. */
export function unitsByFloor(units: Unit[]): { floor: number; units: Unit[] }[] {
  const floors = new Map<number, Unit[]>()
  for (const u of units) floors.set(u.floor, [...(floors.get(u.floor) ?? []), u])
  return [...floors].sort(([a], [b]) => b - a).map(([floor, row]) => ({ floor, units: row }))
}

export function findUnit(dev: Development, unitId: string): Unit | undefined {
  return dev.units.find((u) => u.id === unitId)
}
