type Props = { id: string; message?: string }

/** Mensaje de error de un campo; `id` lo enlaza con `aria-describedby`. */
export default function FieldError({ id, message }: Props) {
  if (!message) return null
  return (
    <p id={id} role="alert" className="mt-2 text-sm text-red-400">
      {message}
    </p>
  )
}
