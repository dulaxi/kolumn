import { Children, cloneElement, isValidElement, useId } from 'react'
import FieldError from './FieldError'

function mergeClassNames(...parts) {
  return parts.filter(Boolean).join(' ')
}

/**
 * Field — a label, one control, and either a help line or its error.
 * Label 13px w500 primary; help 12px secondary; the error is a
 * `FieldError` (DESIGN.md §6) and replaces the help line. The control is
 * described by whichever line shows and, on error, gets `aria-invalid` and
 * `error` (so an `Input` / `Textarea` draws its danger border too).
 */
export default function Field({ label, htmlFor, help, error, className = '', children }) {
  const uid = useId()
  const lineId = `${htmlFor || uid}-${error ? 'error' : 'help'}`
  const hasLine = Boolean(error || help)

  const only = Children.count(children) === 1 && isValidElement(children) ? children : null
  const control = only
    ? cloneElement(only, {
        'aria-describedby': mergeClassNames(only.props['aria-describedby'], hasLine ? lineId : '') || undefined,
        ...(error ? { 'aria-invalid': true, error: typeof only.type === 'string' ? undefined : true } : {}),
      })
    : children

  return (
    <div className={mergeClassNames('flex flex-col', className)}>
      {label && (
        <label htmlFor={htmlFor} className="mb-1.5 text-footnote font-medium text-[var(--text-primary)]">
          {label}
        </label>
      )}
      {control}
      {error ? (
        <FieldError id={lineId}>{error}</FieldError>
      ) : help ? (
        <p id={lineId} className="mt-1.5 text-caption text-[var(--text-secondary)]">
          {help}
        </p>
      ) : null}
    </div>
  )
}
