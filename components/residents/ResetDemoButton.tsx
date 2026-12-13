'use client'

import { usePortal } from './PortalProvider'

type Props = { label: string; note: string }

export default function ResetDemoButton({ label, note }: Props) {
  const { resetDemo, ready } = usePortal()
  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={resetDemo}
        disabled={!ready}
        className="border border-line px-4 py-2 text-xs uppercase tracking-[0.15em] text-muted hover:border-accent hover:text-white disabled:opacity-60"
      >
        {label}
      </button>
      <p className="text-xs text-muted">{note}</p>
    </div>
  )
}
