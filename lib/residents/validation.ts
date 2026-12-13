import type { z } from 'zod'

/** Códigos que el cliente traduce. */
export type FieldErrorCode = 'required' | 'tooShort' | 'tooLong' | 'invalid'

const isEmpty = (v: unknown) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '')

/** Primer error de zod por campo, traducido a un código. */
export function fieldErrors<F extends string>(error: z.ZodError, input: Record<string, unknown>): Partial<Record<F, FieldErrorCode>> {
  const errors: Partial<Record<F, FieldErrorCode>> = {}
  for (const issue of error.issues) {
    const field = issue.path[0] as F
    if (errors[field]) continue
    errors[field] = isEmpty(input[field])
      ? 'required'
      : issue.code === 'too_small'
        ? 'tooShort'
        : issue.code === 'too_big'
          ? 'tooLong'
          : 'invalid'
  }
  return errors
}
