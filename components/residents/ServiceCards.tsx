'use client'

import Link from 'next/link'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries/en'
import { usePortal } from './PortalProvider'
import { usePackages } from './usePackages'
import { useTickets } from './useTickets'
import { useVisitors } from './useVisitors'

type Props = { locale: Locale; dict: Dictionary['residents'] }

/** Tarjetas compactas del inicio: paquetes por recoger, visitas de hoy y reportes abiertos. */
export default function ServiceCards({ locale, dict }: Props) {
  const { ready } = usePortal()
  const { pending } = usePackages()
  const { today } = useVisitors()
  const { open } = useTickets()
  const cards = [
    { id: 'packages', title: dict.home.packagesCard, count: pending },
    { id: 'visitors', title: dict.home.visitorsCard, count: today },
    { id: 'services', title: dict.home.ticketsCard, count: open },
  ]

  return (
    <ul className="grid gap-6 sm:grid-cols-3">
      {cards.map((card) => (
        <li key={card.id}>
          <Link href={`/${locale}/residents/${card.id}`} className="block h-full border border-line bg-surface p-5 hover:border-accent">
            <span className="block text-xs uppercase tracking-[0.2em] text-accent">{card.title}</span>
            <span className="mt-2 block font-display text-4xl">{ready ? card.count : '–'}</span>
            <span className="mt-2 block text-xs uppercase tracking-[0.15em] text-muted">{dict.home.cardView} →</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
