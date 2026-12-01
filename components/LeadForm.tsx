'use client'

import { type FormEvent, useId, useState } from 'react'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import type { LeadErrors, LeadField } from '@/lib/leads/schema'
import { CAL_URL, portfolioContactUrl } from '@/lib/site'

type Props = {
  locale: Locale
  development: string
  unitId?: string
  dict: Pick<Dictionary, 'lead'>
}

type State = { kind: 'idle' | 'sending' | 'sent' | 'failed'; errors: LeadErrors }

const VISIBLE: LeadField[] = ['name', 'email', 'phone', 'message', 'consent']
const inputClass =
  'w-full border border-line bg-black px-3 py-2.5 text-sm text-white placeholder:text-muted focus:border-accent focus:outline-none aria-invalid:border-red-400'

export default function LeadForm({ locale, development, unitId, dict }: Props) {
  const l = dict.lead
  const id = useId()
  const [state, setState] = useState<State>({ kind: 'idle', errors: {} })

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setState({ kind: 'sending', errors: {} })
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.get('name'),
          email: form.get('email'),
          phone: form.get('phone'),
          message: form.get('message'),
          consent: form.get('consent') === 'on',
          website: form.get('website'),
          development,
          unitId,
          locale,
        }),
      })
      if (res.ok) return setState({ kind: 'sent', errors: {} })
      const body: { errors?: LeadErrors } = await res.json().catch(() => ({}))
      const errors = body.errors ?? {}
      // Errores de campos no visibles (desarrollo, unidad) se muestran como fallo general.
      const visible = Object.keys(errors).every((f) => VISIBLE.includes(f as LeadField))
      setState({ kind: visible && res.status === 422 ? 'idle' : 'failed', errors })
    } catch {
      setState({ kind: 'failed', errors: {} })
    }
  }

  if (state.kind === 'sent') {
    return (
      <div role="status" className="flex flex-col gap-4 border border-accent bg-surface p-6 md:p-8">
        <p className="font-display text-3xl text-accent">{l.successTitle}</p>
        <p className="text-muted">{l.successBody}</p>
        <p className="mt-2 border-t border-line pt-4">{l.ctaTitle}</p>
        <div className="flex flex-wrap gap-3 text-sm">
          <a
            href={portfolioContactUrl(locale)}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-accent-strong px-4 py-2 font-medium text-black hover:bg-accent"
          >
            {l.ctaContact}
          </a>
          <a
            href={CAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="border border-accent-strong px-4 py-2 text-accent hover:bg-accent-strong hover:text-black"
          >
            {l.ctaBook}
          </a>
        </div>
      </div>
    )
  }

  const field = (name: LeadField) => {
    const code = state.errors[name]
    return {
      id: `${id}-${name}`,
      name,
      'aria-invalid': code ? true : undefined,
      'aria-describedby': code ? `${id}-${name}-error` : undefined,
    }
  }
  const error = (name: LeadField) =>
    state.errors[name] && (
      <p id={`${id}-${name}-error`} className="mt-1.5 text-xs text-red-400">
        {l.errors[state.errors[name]]}
      </p>
    )
  const label = (name: LeadField, text: string) => (
    <label htmlFor={`${id}-${name}`} className="mb-1.5 block text-xs uppercase tracking-[0.15em] text-muted">
      {text}
    </label>
  )

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          {label('name', l.name)}
          <input {...field('name')} type="text" autoComplete="name" required maxLength={80} className={inputClass} />
          {error('name')}
        </div>
        <div>
          {label('email', l.email)}
          <input {...field('email')} type="email" autoComplete="email" required className={inputClass} />
          {error('email')}
        </div>
      </div>
      <div>
        {label('phone', l.phone)}
        <input {...field('phone')} type="tel" autoComplete="tel" maxLength={20} className={inputClass} />
        {error('phone')}
      </div>
      <div>
        {label('message', l.message)}
        <textarea {...field('message')} rows={4} maxLength={1000} className={inputClass} />
        {error('message')}
      </div>
      {/* Honeypot: invisible para personas; los bots suelen llenarlo. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-website`}>Website</label>
        <input id={`${id}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <div>
        <label className="flex cursor-pointer items-start gap-3 text-sm text-muted">
          <input
            {...field('consent')}
            type="checkbox"
            required
            className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-accent-strong)]"
          />
          {l.consent}
        </label>
        {error('consent')}
      </div>
      {state.kind === 'failed' && (
        <p role="alert" className="text-sm text-red-400">
          {l.failed}
        </p>
      )}
      <button
        type="submit"
        disabled={state.kind === 'sending'}
        className="self-start bg-accent-strong px-6 py-3 text-sm font-medium text-black transition-colors hover:bg-accent disabled:opacity-60"
      >
        {state.kind === 'sending' ? l.sending : l.submit}
      </button>
    </form>
  )
}
