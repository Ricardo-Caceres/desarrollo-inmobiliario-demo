import type { Locale } from '@/i18n/config'

type Params = { development: string; unitId?: string; locale: Locale }

/** Mensaje prellenado que abriría WhatsApp en un sitio real. */
export function whatsappMessage({ development, unitId, locale }: Params): string {
  if (locale === 'es') {
    const subject = unitId ? `la unidad ${unitId} de ${development}` : development
    return `Hola, me interesa ${subject}. ¿Me pueden dar más información?`
  }
  const subject = unitId ? `unit ${unitId} at ${development}` : development
  return `Hi, I'm interested in ${subject}. Could you send me more information?`
}
