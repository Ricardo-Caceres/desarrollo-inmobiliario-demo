'use client'

import Link from 'next/link'
import { useId, useState } from 'react'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { floorLabel, unitHref } from '@/lib/content/labels'
import { formatPrice } from '@/lib/content/queries'
import type { Development, Unit } from '@/lib/content/schema'
import { filterUnits, unitsByFloor } from '@/lib/units/filter'

type Props = {
  locale: Locale
  slug: string
  currency: Development['currency']
  /** Nombres ya localizados por prototipo. */
  types: { id: string; name: string }[]
  units: Unit[]
  dict: Pick<Dictionary, 'units'>
}

const cellByStatus: Record<Unit['status'], string> = {
  available: 'border-accent text-accent hover:bg-accent hover:text-black',
  reserved: 'border-dashed border-muted text-muted hover:border-accent',
  sold: 'border-line text-muted line-through hover:border-muted',
}

const dotByStatus: Record<Unit['status'], string> = {
  available: 'bg-accent',
  reserved: 'border border-dashed border-muted',
  sold: 'bg-line',
}

export default function UnitSelector({ locale, slug, currency, types, units, dict }: Props) {
  const u = dict.units
  const [typeId, setTypeId] = useState<string>('')
  const [onlyAvailable, setOnlyAvailable] = useState(true)
  const availableId = useId()

  const matches = filterUnits(units, { typeId, onlyAvailable })
  const matchIds = new Set(matches.map((m) => m.id))
  const typeName = new Map(types.map((t) => [t.id, t.name]))
  const sortedMatches = [...matches].sort((a, b) => a.price - b.price)
  const describe = (unit: Unit) =>
    `${unit.id} · ${typeName.get(unit.typeId)} · ${u.status[unit.status]} · ${formatPrice(unit.price, currency, locale)}`

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="sr-only">{u.filterType}</legend>
          {[{ id: '', name: u.allTypes }, ...types].map((t) => (
            <button
              key={t.id || 'all'}
              type="button"
              aria-pressed={typeId === t.id}
              onClick={() => setTypeId(t.id)}
              className="border border-line px-3 py-1.5 text-sm text-muted transition-colors hover:border-accent hover:text-accent aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-black"
            >
              {t.name}
            </button>
          ))}
        </fieldset>
        <label htmlFor={availableId} className="flex cursor-pointer items-center gap-2 text-sm text-muted">
          <input
            id={availableId}
            type="checkbox"
            checked={onlyAvailable}
            onChange={(e) => setOnlyAvailable(e.target.checked)}
            className="h-4 w-4 accent-[var(--color-accent-strong)]"
          />
          {u.onlyAvailable}
        </label>
        <p className="text-sm text-muted" aria-live="polite">
          <span className="text-accent">{matches.length}</span> / {units.length} {u.matching}
        </p>
      </div>

      {/* Edificio: un renglón por nivel; lo que no coincide queda como caja vacía, fuera del orden de tabulación. */}
      <div className="border border-line bg-surface p-4 md:p-6">
        <ul className="flex flex-col gap-2">
          {unitsByFloor(units).map(({ floor, units: row }) => (
            <li key={floor} className="flex items-stretch gap-2">
              <span className="flex w-20 shrink-0 items-center text-[0.65rem] uppercase tracking-[0.15em] text-muted md:w-28 md:text-xs">
                {floorLabel(floor, dict)}
              </span>
              <ul className="flex flex-1 gap-1.5 md:gap-2">
                {row.map((unit) => {
                  const match = matchIds.has(unit.id)
                  return (
                    <li key={unit.id} className="min-w-0 flex-1">
                      {match ? (
                        <Link
                          href={unitHref(locale, slug, unit.id)}
                          aria-label={describe(unit)}
                          title={describe(unit)}
                          className={`flex h-10 items-center justify-center border text-[0.65rem] tabular-nums transition md:h-12 md:text-xs ${cellByStatus[unit.status]}`}
                        >
                          {unit.id}
                        </Link>
                      ) : (
                        // Sin texto: una caja tenue conserva la forma del edificio sin contenido ilegible.
                        <span data-unit={unit.id} aria-hidden="true" className="block h-10 border border-line/60 md:h-12" />
                      )}
                    </li>
                  )
                })}
              </ul>
            </li>
          ))}
        </ul>
        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-4 text-xs text-muted">
          {(['available', 'reserved', 'sold'] as const).map((s) => (
            <li key={s} className="flex items-center gap-2">
              <span aria-hidden="true" className={`h-2.5 w-2.5 ${dotByStatus[s]}`} />
              {u.status[s]}
            </li>
          ))}
        </ul>
      </div>

      {sortedMatches.length === 0 ? (
        <p className="text-muted">{u.noResults}</p>
      ) : (
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead className="text-xs uppercase tracking-[0.15em] text-muted">
              <tr className="border-b border-line">
                <th scope="col" className="py-3 pr-4 font-normal">{u.unit}</th>
                <th scope="col" className="py-3 pr-4 font-normal">{u.type}</th>
                <th scope="col" className="py-3 pr-4 font-normal">{u.level}</th>
                <th scope="col" className="py-3 pr-4 font-normal">{u.view}</th>
                <th scope="col" className="py-3 pr-4 font-normal">{u.statusTitle}</th>
                <th scope="col" className="py-3 pr-4 text-right font-normal">{u.price}</th>
                <th scope="col" className="py-3 font-normal"><span className="sr-only">{u.viewUnit}</span></th>
              </tr>
            </thead>
            <tbody>
              {sortedMatches.map((unit) => (
                <tr key={unit.id} className="border-b border-line">
                  <th scope="row" className="py-3 pr-4 font-normal tabular-nums">{unit.id}</th>
                  <td className="py-3 pr-4">{typeName.get(unit.typeId)}</td>
                  <td className="py-3 pr-4 text-muted">{floorLabel(unit.floor, dict)}</td>
                  <td className="py-3 pr-4 text-muted">{u.views[unit.view]}</td>
                  <td className="py-3 pr-4 text-muted">{u.status[unit.status]}</td>
                  <td className="py-3 pr-4 text-right tabular-nums text-accent">{formatPrice(unit.price, currency, locale)}</td>
                  <td className="py-3 text-right">
                    <Link href={unitHref(locale, slug, unit.id)} className="text-accent underline-offset-4 hover:underline">
                      {u.viewUnit}
                      <span className="sr-only"> {unit.id}</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
