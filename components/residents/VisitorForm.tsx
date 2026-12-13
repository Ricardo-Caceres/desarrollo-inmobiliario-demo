'use client'

import { type FormEvent, useId, useState } from 'react'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { fill } from '@/lib/i18n/fill'
import { addDays, toDateKey } from '@/lib/residents/dates'
import { tokenFor } from '@/lib/residents/ids'
import { VISITOR_KINDS } from '@/lib/residents/schema'
import { buildVisitorPass, MAX_ADVANCE_DAYS, type VisitorErrors, validateVisitor } from '@/lib/residents/visitors'
import FieldError from './FieldError'
import { inputClass, labelClass, submitClass } from './formStyles'
import { usePortal } from './PortalProvider'

type Props = { dict: Dictionary['residents']['visitors'] }
type Field = 'name' | 'date' | 'from' | 'to' | 'plate'

export default function VisitorForm({ dict }: Props) {
  const f = dict.form
  const id = useId()
  const { dispatch, now, ready, state } = usePortal()
  const [name, setName] = useState('')
  const [kind, setKind] = useState<(typeof VISITOR_KINDS)[number]>(VISITOR_KINDS[0])
  const [pickedDate, setPickedDate] = useState('')
  const [from, setFrom] = useState('09:00')
  const [to, setTo] = useState('10:00')
  const [plate, setPlate] = useState('')
  const [errors, setErrors] = useState<VisitorErrors>({})
  const [created, setCreated] = useState<string | null>(null)

  // Antes de montar no hay fecha: así el HTML del servidor y el del cliente coinciden.
  const today = ready ? toDateKey(now()) : ''
  const date = pickedDate || today

  function submit(event: FormEvent) {
    event.preventDefault()
    setCreated(null)
    const current = now()
    const result = validateVisitor({ name, kind, date, from, to, plate }, current)
    if (!result.ok) return setErrors(result.errors)
    setErrors({})
    const pass = buildVisitorPass(result.data, current, () => tokenFor(current, state.visitors.length))
    dispatch({ type: 'addVisitor', pass })
    setName('')
    setPlate('')
    setCreated(fill(f.created, { name: pass.name, code: pass.code }))
  }

  const error = (field: Field) => errors[field] && f.errors[errors[field]]
  const describedBy = (field: Field) => (errors[field] ? `${id}-${field}-error` : undefined)
  const invalid = (field: Field) => (errors[field] ? true : undefined)

  return (
    <form onSubmit={submit} noValidate aria-labelledby={`${id}-heading`} className="flex min-w-0 flex-col gap-5 border border-line bg-surface p-6 print:hidden">
      <div>
        <h2 id={`${id}-heading`} className="font-display text-2xl text-accent">
          {f.title}
        </h2>
        <p className="mt-2 text-sm text-muted">{f.intro}</p>
      </div>
      <div>
        <label htmlFor={`${id}-name`} className={labelClass}>
          {f.name}
        </label>
        <input
          id={`${id}-name`}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={invalid('name')}
          aria-describedby={describedBy('name')}
          className={inputClass}
        />
        <FieldError id={`${id}-name-error`} message={error('name')} />
      </div>
      <div>
        <label htmlFor={`${id}-kind`} className={labelClass}>
          {f.kind}
        </label>
        <select id={`${id}-kind`} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className={inputClass}>
          {VISITOR_KINDS.map((k) => (
            <option key={k} value={k}>
              {dict.kinds[k]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-date`} className={labelClass}>
          {f.date}
        </label>
        <input
          id={`${id}-date`}
          type="date"
          value={date}
          min={today || undefined}
          max={today ? addDays(today, MAX_ADVANCE_DAYS) : undefined}
          onChange={(e) => setPickedDate(e.target.value)}
          aria-invalid={invalid('date')}
          aria-describedby={describedBy('date')}
          className={inputClass}
        />
        <FieldError id={`${id}-date-error`} message={error('date')} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor={`${id}-from`} className={labelClass}>
            {f.from}
          </label>
          <input
            id={`${id}-from`}
            type="time"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            aria-invalid={invalid('from')}
            aria-describedby={describedBy('from')}
            className={inputClass}
          />
          <FieldError id={`${id}-from-error`} message={error('from')} />
        </div>
        <div>
          <label htmlFor={`${id}-to`} className={labelClass}>
            {f.to}
          </label>
          <input
            id={`${id}-to`}
            type="time"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            aria-invalid={invalid('to')}
            aria-describedby={describedBy('to')}
            className={inputClass}
          />
          <FieldError id={`${id}-to-error`} message={error('to')} />
        </div>
      </div>
      <div>
        <label htmlFor={`${id}-plate`} className={labelClass}>
          {f.plate}
        </label>
        <input
          id={`${id}-plate`}
          type="text"
          value={plate}
          onChange={(e) => setPlate(e.target.value)}
          aria-invalid={invalid('plate')}
          aria-describedby={describedBy('plate')}
          className={inputClass}
        />
        <FieldError id={`${id}-plate-error`} message={error('plate')} />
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
