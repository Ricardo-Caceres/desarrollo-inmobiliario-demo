'use client'

import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { fill } from '@/lib/i18n/fill'
import { bookingEndMinute, canCancel, upcomingBookings } from '@/lib/residents/bookings'
import { getAmenity } from '@/lib/residents/data'
import { formatDateKey, formatMxn, timeRange } from '@/lib/residents/format'
import { usePortal } from './PortalProvider'

type Props = { locale: Locale; dict: Dictionary['residents'] }

export default function MyBookings({ locale, dict }: Props) {
  const b = dict.bookings
  const { state, dispatch, now, ready, resident } = usePortal()
  const current = now()
  const bookings = ready ? upcomingBookings(state.bookings, resident.id, current) : []

  return (
    <section aria-labelledby="my-bookings" className="min-w-0">
      <h2 id="my-bookings" className="font-display text-3xl">
        {b.title}
      </h2>
      {ready && bookings.length === 0 && <p className="mt-4 text-sm text-muted">{b.empty}</p>}
      <ul className="mt-4 flex flex-col gap-px border border-line bg-line empty:hidden">
        {bookings.map((booking) => {
          const amenity = getAmenity(booking.amenityId)
          if (!amenity) return null
          const cancellable = canCancel(booking, amenity, current)
          return (
            <li key={booking.id} className="bg-black p-4">
              <p className="font-display text-xl text-accent">{amenity.name[locale]}</p>
              <p className="mt-1 text-sm first-letter:uppercase">
                {formatDateKey(booking.date, locale, { weekday: 'long', day: 'numeric', month: 'long' })}
              </p>
              <p className="text-sm text-muted">{timeRange(booking.startMinute, bookingEndMinute(booking, amenity))}</p>
              {(booking.guests || amenity.depositMxn > 0) && (
                <p className="mt-1 text-xs text-muted">
                  {[
                    booking.guests ? fill(b.guests, { n: booking.guests }) : null,
                    amenity.depositMxn > 0 ? fill(b.deposit, { amount: formatMxn(amenity.depositMxn, locale) }) : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
              <button
                type="button"
                disabled={!cancellable}
                aria-describedby={cancellable ? undefined : `${booking.id}-note`}
                onClick={() => dispatch({ type: 'cancel', bookingId: booking.id })}
                className="mt-3 border border-line px-3 py-1.5 text-xs uppercase tracking-[0.15em] text-muted hover:border-accent hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {b.cancel}
              </button>
              {!cancellable && (
                <p id={`${booking.id}-note`} className="mt-2 text-xs text-muted">
                  {fill(b.cancelBlocked, { hours: amenity.cancelNoticeHours })}
                </p>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
