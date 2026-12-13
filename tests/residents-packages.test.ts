import { describe, expect, it } from 'vitest'
import { pendingPackages, resolvePackages, sortPackages } from '@/lib/residents/packages'
import { seedPackages } from '@/lib/residents/packages-data'
import { emptyState, parsePortalState, portalReducer } from '@/lib/residents/state'

const now = new Date(2026, 5, 15, 9, 30)

describe('seedPackages', () => {
  it('trae 2 esperando y 3 recogidos, con fechas relativas a now', () => {
    const seed = seedPackages(now)
    expect(seed.filter((p) => p.status === 'waiting')).toHaveLength(2)
    expect(seed.filter((p) => p.status === 'pickedUp')).toHaveLength(3)
    expect(seed.every((p) => new Date(p.receivedAt) < now)).toBe(true)
    expect(seed.filter((p) => p.status === 'pickedUp').every((p) => p.pickedUpAt && p.pickedUpAt > p.receivedAt)).toBe(true)
    expect(seedPackages(new Date(2027, 0, 1))[0].receivedAt).not.toBe(seed[0].receivedAt)
  })
})

describe('paquetes', () => {
  it('marca como recogidos los ids guardados y baja los pendientes', () => {
    const seed = seedPackages(now)
    expect(pendingPackages(resolvePackages(seed, []))).toBe(2)
    const resolved = resolvePackages(seed, ['seed-pkg-1'])
    expect(resolved.find((p) => p.id === 'seed-pkg-1')?.status).toBe('pickedUp')
    expect(pendingPackages(resolved)).toBe(1)
    expect(pendingPackages(resolvePackages(seed, ['seed-pkg-1', 'seed-pkg-2', 'inexistente']))).toBe(0)
  })
  it('esperando primero y, en cada grupo, lo más reciente arriba', () => {
    const sorted = sortPackages(seedPackages(now))
    expect(sorted.map((p) => p.id)).toEqual(['seed-pkg-1', 'seed-pkg-2', 'seed-pkg-3', 'seed-pkg-4', 'seed-pkg-5'])
  })
  it('pickUpPackage es idempotente', () => {
    const once = portalReducer(emptyState, { type: 'pickUpPackage', packageId: 'seed-pkg-1' })
    expect(once.pickedUpPackageIds).toEqual(['seed-pkg-1'])
    expect(portalReducer(once, { type: 'pickUpPackage', packageId: 'seed-pkg-1' })).toBe(once)
  })
  it('un estado previo sin paquetería sigue siendo válido y conserva lo recogido tras JSON', () => {
    const legacy = { version: 1, bookings: [] }
    expect(parsePortalState(legacy)?.pickedUpPackageIds).toEqual([])
    const state = portalReducer(emptyState, { type: 'pickUpPackage', packageId: 'seed-pkg-2' })
    expect(parsePortalState(JSON.parse(JSON.stringify(state)))).toEqual(state)
  })
})
