'use client'

import Link from 'next/link'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { bookingEndMinute, upcomingBookings } from '@/lib/residents/bookings'
import { getAmenity } from '@/lib/residents/data'
import { formatDateKey, timeRange } from '@/lib/residents/format'
import { usePortal } from './PortalProvider'

type Props = { locale: Locale; dict: Dictionary['residents'] }

export default function NextBooking({ locale, dict }: Props) {
  const { state, now, ready, resident } = usePortal()
  const next = ready ? upcomingBookings(state.bookings, resident.id, now())[0] : undefined
  const amenity = next && getAmenity(next.amenityId)

  return (
    <div className="border border-line bg-surface p-6 md:p-8">
      <p className="text-xs uppercase tracking-[0.25em] text-accent">{dict.home.nextTitle}</p>
      {next && amenity ? (
        <>
          <p className="mt-3 font-display text-3xl">{amenity.name[locale]}</p>
          <p className="mt-1 first-letter:uppercase text-muted">
            {formatDateKey(next.date, locale, { weekday: 'long', day: 'numeric', month: 'long' })},{' '}
            {timeRange(next.startMinute, bookingEndMinute(next, amenity))}
          </p>
        </>
      ) : (
        <>
          <p className="mt-3 text-muted">{ready ? dict.home.nextEmpty : dict.portal.loading}</p>
          {ready && (
            <Link
              href={`/${locale}/residents/amenities`}
              className="mt-5 inline-block bg-accent-strong px-6 py-3 text-xs font-medium uppercase tracking-[0.2em] text-black hover:bg-accent"
            >
              {dict.home.nextCta}
            </Link>
          )}
        </>
      )}
    </div>
  )
}
