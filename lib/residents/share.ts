export type ShareDeps = {
  share?: (data: { title: string; text: string }) => Promise<void>
  writeText?: (text: string) => Promise<void>
}
export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'unavailable'

/** Comparte con la hoja nativa si existe; si no, copia el texto al portapapeles. Cancelar no es un fallo. */
export async function shareText(title: string, text: string, { share, writeText }: ShareDeps): Promise<ShareOutcome> {
  if (share) {
    try {
      await share({ title, text })
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
      // Cualquier otro fallo de la hoja nativa: se intenta copiar.
    }
  }
  if (writeText) {
    try {
      await writeText(text)
      return 'copied'
    } catch {
      return 'unavailable'
    }
  }
  return 'unavailable'
}
