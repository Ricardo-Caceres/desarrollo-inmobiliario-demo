'use client'

import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { fill } from '@/lib/i18n/fill'
import { formatInstant } from '@/lib/residents/format'
import type { Package } from '@/lib/residents/packages'
import { badgeClass, secondaryButtonClass } from './formStyles'
import { usePortal } from './PortalProvider'
import { usePackages } from './usePackages'

type Props = { locale: Locale; dict: Dictionary['residents'] }

const dateTime: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }

export default function PackageList({ locale, dict }: Props) {
  const p = dict.packages
  const { dispatch, ready } = usePortal()
  const { packages } = usePackages()

  if (!ready) return <p className="text-muted">{dict.portal.loading}</p>

  const waiting = packages.filter((x) => x.status === 'waiting')
  const picked = packages.filter((x) => x.status === 'pickedUp')

  const renderItem = (pkg: Package) => (
    <li key={pkg.id} className="flex min-w-0 flex-wrap items-center justify-between gap-4 bg-black p-4 md:p-5">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2">
          <span className="break-words font-display text-xl">{pkg.carrier}</span>
          <span className={`${badgeClass} ${pkg.status === 'waiting' ? 'border-accent text-accent' : 'border-line text-muted'}`}>
            {pkg.status === 'waiting' ? p.waiting : p.pickedUp}
          </span>
        </p>
        <p className="mt-1 text-sm text-muted">{fill(p.tracking, { hint: pkg.trackingHint })}</p>
        <p className="text-xs text-muted">
          {fill(p.received, { date: formatInstant(pkg.receivedAt, locale, dateTime) })} · {fill(p.location, { location: pkg.location[locale] })}
        </p>
        {pkg.pickedUpAt && <p className="text-xs text-muted">{fill(p.pickedAt, { date: formatInstant(pkg.pickedUpAt, locale, dateTime) })}</p>}
      </div>
      {pkg.status === 'waiting' && (
        <button
          type="button"
          aria-label={fill(p.markPickedNamed, { carrier: pkg.carrier, hint: pkg.trackingHint })}
          onClick={() => dispatch({ type: 'pickUpPackage', packageId: pkg.id })}
          className={secondaryButtonClass}
        >
          {p.markPicked}
        </button>
      )}
    </li>
  )

  return (
    <div className="flex min-w-0 flex-col gap-10">
      <section aria-labelledby="packages-waiting" className="flex flex-col gap-4">
        <h2 id="packages-waiting" className="font-display text-3xl">
          {p.waitingTitle}
        </h2>
        {waiting.length === 0 && <p className="text-sm text-muted">{p.emptyWaiting}</p>}
        <ul className="flex flex-col gap-px border border-line bg-line empty:hidden">{waiting.map(renderItem)}</ul>
      </section>
      <section aria-labelledby="packages-picked" className="flex flex-col gap-4">
        <h2 id="packages-picked" className="font-display text-3xl">
          {p.pickedTitle}
        </h2>
        {picked.length === 0 && <p className="text-sm text-muted">{p.emptyPicked}</p>}
        <ul className="flex flex-col gap-px border border-line bg-line empty:hidden">{picked.map(renderItem)}</ul>
      </section>
    </div>
  )
}
