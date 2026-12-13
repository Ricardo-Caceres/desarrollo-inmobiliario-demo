'use client'

import { useEffect, useState } from 'react'

type Props = { value: string; label: string; failedText: string }

/** QR real en SVG; la librería se carga bajo demanda para no pesar en el resto del portal. */
export default function QrCode({ value, label, failedText }: Props) {
  const [result, setResult] = useState<{ value: string; svg: string | null } | null>(null)

  useEffect(() => {
    let cancelled = false
    import('qrcode')
      .then(({ toString: toSvg }) => toSvg(value, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' }))
      .then((svg) => !cancelled && setResult({ value, svg }))
      .catch(() => !cancelled && setResult({ value, svg: null }))
    return () => {
      cancelled = true
    }
  }, [value])

  const current = result?.value === value ? result : null
  if (current && !current.svg) return <p className="text-xs text-muted">{failedText}</p>
  // El SVG lo genera la librería a partir del texto; fondo claro fijo para que el lector lo distinga.
  return (
    <div
      role="img"
      aria-label={label}
      className="h-36 w-36 shrink-0 bg-white p-1 [&>svg]:h-full [&>svg]:w-full"
      dangerouslySetInnerHTML={current?.svg ? { __html: current.svg } : undefined}
    />
  )
}
