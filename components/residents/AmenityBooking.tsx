'use client'

import { useId, useState } from 'react'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { fill } from '@/lib/i18n/fill'
import { type BookingError, bookingEndMinute, slotAvailability, type SlotState, validateBooking } from '@/lib/residents/bookings'
import { AMENITIES } from '@/lib/residents/data'
import { addDays, minutesToTime, toDateKey } from '@/lib/residents/dates'
import { formatDateKey, formatMxn, timeRange } from '@/lib/residents/format'
import { usePortal } from './PortalProvider'

type Props = { locale: Locale; dict: Dictionary['residents'] }

type Feedback = { kind: 'ok'; text: string } | { kind: 'error'; reason: BookingError }

const inputClass =
  'w-full border border-line bg-black px-3 py-2.5 text-sm text-white focus:border-accent focus:outline-none'
const labelClass = 'mb-2 block text-xs uppercase tracking-[0.15em] text-muted'

export default function AmenityBooking({ locale, dict }: Props) {
  const a = dict.amenities
  const id = useId()
  const { state, dispatch, now, ready, resident } = usePortal()
  const [amenityId, setAmenityId] = useState(AMENITIES[0].id)
  const [date, setDate] = useState<string | null>(null)
  const [start, setStart] = useState<number | null>(null)
  const [slots, setSlots] = useState(1)
  const [guests, setGuests] = useState('')
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  if (!ready) return <p className="text-muted">{dict.portal.loading}</p>

  const current = now()
  const amenity = AMENITIES.find((x) => x.id === amenityId) ?? AMENITIES[0]
  const today = toDateKey(current)
  const day = date ?? today
  const days = Array.from({ length: amenity.maxAdvanceDays + 1 }, (_, i) => addDays(today, i))
  const availability = slotAvailability(amenity, day, state.bookings, resident.id, current)
  const selectedEnd = start === null ? null : bookingEndMinute({ startMinute: start, slots }, amenity)

  const slotStateLabel: Record<SlotState, string> = {
    free: amenity.capacity > 1 ? '' : a.slotFree,
    full: a.slotFull,
    past: a.slotPast,
    mine: a.slotMine,
  }
  const duration = (n: number) => {
    const minutes = n * amenity.slotMinutes
    return minutes % 60 === 0 ? fill(a.durationHours, { n: minutes / 60 }) : fill(a.durationMinutes, { n: minutes })
  }
  const errorText = (reason: BookingError) =>
    fill(dict.errors[reason], {
      max: reason === 'limit' ? amenity.maxActivePerResident : amenity.maxSlotsPerBooking,
      hours: amenity.minNoticeHours,
      days: amenity.maxAdvanceDays,
    })

  function selectAmenity(next: string) {
    setAmenityId(next)
    setDate(null)
    setStart(null)
    setSlots(1)
    setFeedback(null)
  }

  function confirm() {
    if (start === null) return
    const request = { date: day, startMinute: start, slots }
    const result = validateBooking(request, amenity, state.bookings, resident.id, current)
    if (!result.ok) return setFeedback({ kind: 'error', reason: result.reason })
    const guestCount = Math.max(0, Math.floor(Number(guests) || 0))
    dispatch({
      type: 'book',
      booking: {
        id: `bk-${current.getTime()}-${amenity.id}-${day}-${start}`,
        amenityId: amenity.id,
        residentId: resident.id,
        ...request,
        ...(guestCount > 0 ? { guests: guestCount } : {}),
        createdAt: current.toISOString(),
      },
    })
    setFeedback({
      kind: 'ok',
      text: fill(a.confirmed, {
        amenity: amenity.name[locale],
        date: formatDateKey(day, locale, { weekday: 'long', day: 'numeric', month: 'long' }),
        time: timeRange(start, bookingEndMinute(request, amenity)),
      }),
    })
    setStart(null)
    setSlots(1)
    setGuests('')
  }

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <div>
        <p className={labelClass}>{a.chooseAmenity}</p>
        <div className="flex flex-wrap gap-2">
          {AMENITIES.map((x) => (
            <button
              key={x.id}
              type="button"
              aria-pressed={x.id === amenity.id}
              onClick={() => selectAmenity(x.id)}
              className={`border px-4 py-2 text-sm ${x.id === amenity.id ? 'border-accent bg-surface text-accent' : 'border-line text-muted hover:text-white'}`}
            >
              {x.name[locale]}
            </button>
          ))}
        </div>
      </div>

      <div className="border border-line bg-surface p-6">
        <h3 className="font-display text-2xl text-accent">{amenity.name[locale]}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted">{amenity.description[locale]}</p>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs uppercase tracking-[0.15em] text-muted">{a.hours}</dt>
            <dd>{timeRange(amenity.openMinute, amenity.closeMinute)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-[0.15em] text-muted">{a.capacity}</dt>
            <dd>{amenity.capacity > 1 ? fill(a.capacityShared, { n: amenity.capacity }) : a.capacityExclusive}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-[0.15em] text-muted">{a.deposit}</dt>
            <dd>{amenity.depositMxn > 0 ? formatMxn(amenity.depositMxn, locale) : a.noDeposit}</dd>
          </div>
        </dl>
        <p className="mt-4 text-xs uppercase tracking-[0.15em] text-muted">{a.rulesTitle}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
          {amenity.rules.map((rule) => (
            <li key={rule.en}>{rule[locale]}</li>
          ))}
        </ul>
      </div>

      <div className="min-w-0">
        <p className={labelClass}>{a.chooseDay}</p>
        <div className="flex gap-px overflow-x-auto border border-line bg-line">
          {days.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={key === day}
              onClick={() => {
                setDate(key)
                setStart(null)
                setFeedback(null)
              }}
              className={`shrink-0 px-4 py-3 text-sm first-letter:uppercase ${key === day ? 'bg-accent-strong text-black' : 'bg-black text-muted hover:text-white'}`}
            >
              {formatDateKey(key, locale, { weekday: 'short', day: 'numeric', month: 'short' })}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className={labelClass}>{a.chooseTime}</p>
        <div className="grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-3 lg:grid-cols-4">
          {availability.map((slot) => {
            const selected =
              start !== null && selectedEnd !== null && slot.startMinute >= start && slot.startMinute < selectedEnd
            const stateLabel =
              slot.state === 'free' && amenity.capacity > 1 ? fill(a.slotSpots, { n: slot.remaining }) : slotStateLabel[slot.state]
            return (
              <button
                key={slot.startMinute}
                type="button"
                aria-pressed={selected}
                disabled={slot.state !== 'free'}
                onClick={() => {
                  setStart(slot.startMinute)
                  setFeedback(null)
                }}
                className={`flex flex-col items-start gap-1 p-3 text-left text-sm disabled:cursor-not-allowed disabled:text-muted/60 ${selected ? 'bg-accent-strong text-black' : 'bg-black hover:bg-surface'}`}
              >
                <span>{timeRange(slot.startMinute, slot.endMinute)}</span>
                <span className={`text-xs ${selected ? 'text-black' : 'text-muted'}`}>{stateLabel}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {amenity.maxSlotsPerBooking > 1 && (
          <div>
            <label htmlFor={`${id}-duration`} className={labelClass}>
              {a.duration}
            </label>
            <select id={`${id}-duration`} value={slots} onChange={(e) => setSlots(Number(e.target.value))} className={inputClass}>
              {Array.from({ length: amenity.maxSlotsPerBooking }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {duration(n)}
                </option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label htmlFor={`${id}-guests`} className={labelClass}>
            {a.guests}
          </label>
          <input
            id={`${id}-guests`}
            type="number"
            inputMode="numeric"
            min={0}
            max={30}
            value={guests}
            onChange={(e) => setGuests(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-col items-start gap-4">
        <p className="text-sm text-muted">
          {start === null
            ? a.pickSlot
            : fill(a.selection, { time: `${formatDateKey(day, locale, { day: 'numeric', month: 'short' })}, ${minutesToTime(start)}–${minutesToTime(selectedEnd ?? start)}` })}
        </p>
        <button
          type="button"
          onClick={confirm}
          disabled={start === null}
          className="bg-accent-strong px-6 py-3 text-sm font-medium text-black transition-colors hover:bg-accent disabled:opacity-60"
        >
          {a.confirm}
        </button>
        {feedback?.kind === 'ok' && (
          <p role="status" className="border border-accent bg-surface p-4 text-sm text-accent">
            {feedback.text}
          </p>
        )}
        {feedback?.kind === 'error' && (
          <p role="alert" className="text-sm text-red-400">
            {errorText(feedback.reason)}
          </p>
        )}
      </div>
    </div>
  )
}
