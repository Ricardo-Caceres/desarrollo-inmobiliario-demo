'use client'

import { type FormEvent, useId, useState } from 'react'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { buildNeighborNotice, NEIGHBOR_CATEGORIES, type NeighborNoticeErrors, validateNeighborNotice } from '@/lib/residents/notices'
import { usePortal } from './PortalProvider'

type Props = { dict: Dictionary['residents']['notices'] }

const inputClass =
  'w-full border border-line bg-black px-3 py-2.5 text-sm text-white focus:border-accent focus:outline-none aria-[invalid=true]:border-red-400'
const labelClass = 'mb-2 block text-xs uppercase tracking-[0.15em] text-muted'

export default function NeighborNoticeForm({ dict }: Props) {
  const f = dict.form
  const id = useId()
  const { dispatch, now, ready, resident } = usePortal()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [category, setCategory] = useState<(typeof NEIGHBOR_CATEGORIES)[number]>(NEIGHBOR_CATEGORIES[0])
  const [errors, setErrors] = useState<NeighborNoticeErrors>({})
  const [published, setPublished] = useState(false)

  function submit(event: FormEvent) {
    event.preventDefault()
    setPublished(false)
    const result = validateNeighborNotice({ title, body, category })
    if (!result.ok) return setErrors(result.errors)
    setErrors({})
    dispatch({ type: 'publishNotice', notice: buildNeighborNotice(result.data, resident, now()) })
    setTitle('')
    setBody('')
    setPublished(true)
  }

  const fieldError = (field: 'title' | 'body') =>
    errors[field] && (
      <p id={`${id}-${field}-error`} role="alert" className="mt-2 text-sm text-red-400">
        {f.errors[errors[field]]}
      </p>
    )
  const describedBy = (field: 'title' | 'body') => (errors[field] ? `${id}-${field}-error` : undefined)

  return (
    <form onSubmit={submit} noValidate aria-labelledby={`${id}-heading`} className="flex min-w-0 flex-col gap-5 border border-line bg-surface p-6">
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
        <select
          id={`${id}-category`}
          value={category}
          onChange={(e) => setCategory(e.target.value as typeof category)}
          className={inputClass}
        >
          {NEIGHBOR_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {dict.categories[c]}
            </option>
          ))}
        </select>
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
        {fieldError('title')}
      </div>
      <div>
        <label htmlFor={`${id}-body`} className={labelClass}>
          {f.fieldBody}
        </label>
        <textarea
          id={`${id}-body`}
          rows={5}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          aria-invalid={errors.body ? true : undefined}
          aria-describedby={describedBy('body')}
          className={inputClass}
        />
        {fieldError('body')}
      </div>
      <div className="flex flex-col items-start gap-4">
        <button
          type="submit"
          disabled={!ready}
          className="bg-accent-strong px-6 py-3 text-sm font-medium text-black transition-colors hover:bg-accent disabled:opacity-60"
        >
          {f.submit}
        </button>
        {published && (
          <p role="status" className="border border-accent bg-black p-4 text-sm text-accent">
            {f.published}
          </p>
        )}
      </div>
    </form>
  )
}
