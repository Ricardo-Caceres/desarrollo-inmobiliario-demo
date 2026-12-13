'use client'

import { type FormEvent, useId, useState } from 'react'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { fill } from '@/lib/i18n/fill'
import { tokenFor } from '@/lib/residents/ids'
import { TICKET_CATEGORIES, TICKET_LOCATIONS, TICKET_PRIORITIES } from '@/lib/residents/schema'
import { buildTicket, type TicketErrors, validateTicket } from '@/lib/residents/tickets'
import FieldError from './FieldError'
import { inputClass, labelClass, submitClass } from './formStyles'
import { usePortal } from './PortalProvider'

type Props = { dict: Dictionary['residents']['services'] }

export default function TicketForm({ dict }: Props) {
  const f = dict.form
  const id = useId()
  const { dispatch, now, ready, state } = usePortal()
  const [category, setCategory] = useState<(typeof TICKET_CATEGORIES)[number]>(TICKET_CATEGORIES[0])
  const [location, setLocation] = useState<(typeof TICKET_LOCATIONS)[number]>(TICKET_LOCATIONS[0])
  const [priority, setPriority] = useState<(typeof TICKET_PRIORITIES)[number]>('normal')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [errors, setErrors] = useState<TicketErrors>({})
  const [created, setCreated] = useState<string | null>(null)

  function submit(event: FormEvent) {
    event.preventDefault()
    setCreated(null)
    const result = validateTicket({ category, location, priority, title, description })
    if (!result.ok) return setErrors(result.errors)
    setErrors({})
    const current = now()
    const ticket = buildTicket(result.data, current, () => tokenFor(current, state.tickets.length))
    dispatch({ type: 'saveTicket', ticket })
    setTitle('')
    setDescription('')
    setCreated(fill(f.created, { folio: ticket.folio }))
  }

  const error = (field: 'title' | 'description') => errors[field] && f.errors[errors[field]]
  const describedBy = (field: 'title' | 'description') => (errors[field] ? `${id}-${field}-error` : undefined)

  return (
    <form onSubmit={submit} noValidate aria-labelledby={`${id}-heading`} className="flex min-w-0 flex-col gap-5 border border-line bg-surface p-6 print:hidden">
      <div>
        <h2 id={`${id}-heading`} className="font-display text-2xl text-accent">
          {f.title}
        </h2>
        <p className="mt-2 text-sm text-muted">{f.intro}</p>
      </div>
      <div>
        <label htmlFor={`${id}-category`} className={labelClass}>
          {f.category}
        </label>
        <select id={`${id}-category`} value={category} onChange={(e) => setCategory(e.target.value as typeof category)} className={inputClass}>
          {TICKET_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {dict.categories[c]}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <div>
          <label htmlFor={`${id}-location`} className={labelClass}>
            {f.location}
          </label>
          <select id={`${id}-location`} value={location} onChange={(e) => setLocation(e.target.value as typeof location)} className={inputClass}>
            {TICKET_LOCATIONS.map((l) => (
              <option key={l} value={l}>
                {dict.locations[l]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-priority`} className={labelClass}>
            {f.priority}
          </label>
          <select id={`${id}-priority`} value={priority} onChange={(e) => setPriority(e.target.value as typeof priority)} className={inputClass}>
            {TICKET_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {dict.priorities[p]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor={`${id}-title`} className={labelClass}>
          {f.fieldTitle}
        </label>
        <input
          id={`${id}-title`}
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={describedBy('title')}
          className={inputClass}
        />
        <FieldError id={`${id}-title-error`} message={error('title')} />
      </div>
      <div>
        <label htmlFor={`${id}-description`} className={labelClass}>
          {f.fieldDescription}
        </label>
        <textarea
          id={`${id}-description`}
          rows={5}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={describedBy('description')}
          className={inputClass}
        />
        <FieldError id={`${id}-description-error`} message={error('description')} />
      </div>
      <div className="flex flex-col items-start gap-4">
        <button type="submit" disabled={!ready} className={submitClass}>
          {f.submit}
        </button>
        {created && (
          <p role="status" className="border border-accent bg-black p-4 text-sm text-accent">
            {created}
          </p>
        )}
      </div>
    </form>
  )
}
