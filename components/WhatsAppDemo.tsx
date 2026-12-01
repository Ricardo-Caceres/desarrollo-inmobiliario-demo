'use client'

import { useId, useState } from 'react'
import type { Dictionary } from '@/i18n/dictionaries/en'

type Props = { message: string; dict: Pick<Dictionary, 'lead'> }

// Modo demo: no hay número real, así que en vez de abrir wa.me se muestra el mensaje que se enviaría.
export default function WhatsAppDemo({ message, dict }: Props) {
  const l = dict.lead
  const [open, setOpen] = useState(false)
  const panelId = useId()

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-3 self-start border border-line px-5 py-3 text-sm text-white transition-colors hover:border-accent hover:text-accent"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-accent" aria-hidden="true" focusable="false">
          <path
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
            d="M4.5 19.5l1.2-3.6A8 8 0 1 1 8.4 18.6z M9 9.5c.2 2.4 2.6 4.8 5 5l1.2-1.2 1.8.9-.4 1.5c-3.8.4-8-3.8-7.6-7.6l1.5-.4.9 1.8z"
          />
        </svg>
        {open ? l.whatsappHide : l.whatsapp}
      </button>
      <div id={panelId} hidden={!open} className="border border-line bg-surface p-5">
        <p className="ml-auto max-w-[85%] rounded-sm bg-accent-strong/15 px-4 py-3 text-sm text-white">{message}</p>
        <p className="mt-4 text-xs text-muted">{l.whatsappNote}</p>
      </div>
    </div>
  )
}
