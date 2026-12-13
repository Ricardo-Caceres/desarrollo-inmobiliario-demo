'use client'

import { useState } from 'react'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { fill } from '@/lib/i18n/fill'
import { minutesToTime } from '@/lib/residents/dates'
import { formatDateKey } from '@/lib/residents/format'
import type { VisitorPass } from '@/lib/residents/schema'
import { type ShareDeps, shareText } from '@/lib/residents/share'
import { qrPayload, visitorStatus, type VisitorStatus } from '@/lib/residents/visitors'
import { badgeClass, secondaryButtonClass } from './formStyles'
import { usePortal } from './PortalProvider'
import QrCode from './QrCode'
import { useVisitors } from './useVisitors'

type Props = { locale: Locale; dict: Dictionary['residents']; shareDeps?: ShareDeps }

const STATUS_CLASS: Record<VisitorStatus, string> = {
  active: 'border-emerald-400 text-emerald-400',
  scheduled: 'border-accent text-accent',
  expired: 'border-line text-muted',
  revoked: 'border-red-400 text-red-400',
}

/** Capacidades del navegador, leídas al compartir (no al renderizar) para no tocar `navigator` en el servidor. */
function browserShareDeps(): ShareDeps {
  return {
    share: typeof navigator.share === 'function' ? (data) => navigator.share(data) : undefined,
    writeText: navigator.clipboard ? (text) => navigator.clipboard.writeText(text) : undefined,
  }
}

export default function VisitorPasses({ locale, dict, shareDeps }: Props) {
  const v = dict.visitors
  const { dispatch, ready, resident, now } = usePortal()
  const { passes, current } = useVisitors()
  const [message, setMessage] = useState<string | null>(null)

  if (!ready) return <p className="text-muted">{dict.portal.loading}</p>

  const windowText = (pass: VisitorPass) =>
    fill(v.window, {
      date: formatDateKey(pass.date, locale, { weekday: 'short', day: 'numeric', month: 'long' }),
      from: minutesToTime(pass.fromMinute),
      to: minutesToTime(pass.toMinute),
    })

  async function share(pass: VisitorPass) {
    const text = fill(v.shareText, {
      name: pass.name,
      unit: resident.unit,
      date: formatDateKey(pass.date, locale, { day: 'numeric', month: 'long' }),
      from: minutesToTime(pass.fromMinute),
      to: minutesToTime(pass.toMinute),
      code: pass.code,
    })
    const outcome = await shareText(v.shareTitle, text, shareDeps ?? browserShareDeps())
    setMessage(outcome === 'shared' ? v.shared : outcome === 'copied' ? v.copied : outcome === 'unavailable' ? v.shareFailed : null)
  }

  return (
    <section aria-labelledby="visitor-passes" className="flex min-w-0 flex-col gap-6">
      <h2 id="visitor-passes" className="font-display text-3xl">
        {v.listTitle}
      </h2>
      {passes.length === 0 && <p className="text-sm text-muted">{v.empty}</p>}
      <ul className="flex flex-col gap-4">
        {passes.map((pass) => {
          const status = visitorStatus(pass, current)
          const usable = status === 'active' || status === 'scheduled'
          return (
            <li key={pass.id} className="flex min-w-0 flex-col gap-4 border border-line bg-surface p-5 sm:flex-row md:p-6">
              {usable && <QrCode value={qrPayload(pass, resident.unit)} label={fill(v.qrLabel, { name: pass.name })} failedText={v.qrFailed} />}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`${badgeClass} ${STATUS_CLASS[status]}`}>{v.statuses[status]}</span>
                  <span className={`${badgeClass} border-line text-muted`}>{v.kinds[pass.kind]}</span>
                </div>
                <h3 className="mt-3 break-words font-display text-xl">{pass.name}</h3>
                <p className="mt-1 first-letter:uppercase text-sm text-muted">{windowText(pass)}</p>
                {pass.plate && <p className="text-sm text-muted">{fill(v.plate, { plate: pass.plate.toUpperCase() })}</p>}
                <p className="mt-3 text-xs uppercase tracking-[0.15em] text-muted">{v.codeLabel}</p>
                <p className="font-display text-3xl tracking-[0.2em]">{pass.code}</p>
                {usable && (
                  <div className="mt-4 flex flex-wrap gap-3 print:hidden">
                    <button type="button" aria-label={fill(v.shareNamed, { name: pass.name })} onClick={() => share(pass)} className={secondaryButtonClass}>
                      {v.share}
                    </button>
                    <button
                      type="button"
                      aria-label={fill(v.revokeNamed, { name: pass.name })}
                      onClick={() => dispatch({ type: 'revokeVisitor', passId: pass.id, at: now().toISOString() })}
                      className={secondaryButtonClass}
                    >
                      {v.revoke}
                    </button>
                  </div>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      {message && (
        <p role="status" className="border border-accent bg-black p-4 text-sm text-accent print:hidden">
          {message}
        </p>
      )}
    </section>
  )
}
