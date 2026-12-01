import { z } from 'zod'
import { locales } from '@/i18n/config'

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined))

export const leadSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  // Dígitos con +, espacios, guiones o paréntesis; 7 a 20 caracteres.
  phone: optionalText(20).pipe(z.string().regex(/^\+?[\d\s().-]{7,20}$/).optional()),
  message: optionalText(1000),
  development: z.string().trim().min(1),
  unitId: optionalText(20),
  locale: z.enum(locales),
  consent: z.literal(true),
})

export type Lead = z.infer<typeof leadSchema>
export type LeadField = keyof Lead
/** Códigos que el cliente traduce; el servidor no devuelve textos. */
export type LeadErrorCode = 'required' | 'invalid' | 'tooLong'
export type LeadErrors = Partial<Record<LeadField, LeadErrorCode>>

const isEmpty = (v: unknown) => v === undefined || v === null || v === false || (typeof v === 'string' && v.trim() === '')

/** Primer error por campo, como código estable. */
export function leadErrors(error: z.ZodError, input: Record<string, unknown>): LeadErrors {
  const errors: LeadErrors = {}
  for (const issue of error.issues) {
    const field = issue.path[0] as LeadField
    if (errors[field]) continue
    errors[field] = isEmpty(input[field]) ? 'required' : issue.code === 'too_big' ? 'tooLong' : 'invalid'
  }
  return errors
}
