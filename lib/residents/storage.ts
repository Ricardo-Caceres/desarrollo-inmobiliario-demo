import type { PortalState } from './schema'

export interface PortalStorage {
  /** Datos crudos (sin validar) o null si no hay nada guardado. */
  load(): unknown
  save(state: PortalState): void
}

/** localStorage tolerante a SSR, JSON corrupto y cuotas/privacidad. */
export function browserStorage(key = 'orvale.residents.v1'): PortalStorage {
  return {
    load() {
      try {
        const raw = globalThis.localStorage?.getItem(key)
        return raw ? JSON.parse(raw) : null
      } catch {
        return null
      }
    },
    save(state) {
      try {
        globalThis.localStorage?.setItem(key, JSON.stringify(state))
      } catch {
        // Sin almacenamiento disponible: la demo sigue funcionando en memoria.
      }
    },
  }
}

export function memoryStorage(initial: unknown = null): PortalStorage {
  let data = initial
  return {
    load: () => data,
    save: (state) => {
      data = state
    },
  }
}
