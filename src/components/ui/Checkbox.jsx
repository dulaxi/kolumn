import { forwardRef } from 'react'
import { Check } from '@phosphor-icons/react'

function mergeClassNames(...parts) {
  return parts.filter(Boolean).join(' ')
}

// claude.ai's checkbox (measured 2026-12-10): a 16px box, 5px radius → our
// 6px `rounded-md`. Checked fills with the accent blue and a white tick;
// unchecked is a 1px --border-default box that hovers to mist. Focus is
// Button's 1px blue ring + halo, but 1px out: flush, a blue ring vanishes
// into the blue checked fill. A <button role="checkbox">, so it is a labelable
// element: a wrapping <label> forwards clicks, links inside the label stay
// links.
const BOX =
  'shrink-0 w-4 h-4 p-0 inline-flex items-center justify-center rounded-md border cursor-pointer ' +
  'transition-colors duration-[var(--dur-hover)] ease-hover ' +
  'focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-[var(--fill-accent)] focus-visible:shadow-[var(--focus-halo)] ' +
  'disabled:opacity-40 disabled:cursor-not-allowed'

const CHECKED = 'bg-[var(--fill-accent)] border-[var(--fill-accent)] text-[var(--text-on-fill)]'
const UNCHECKED = 'bg-transparent border-[var(--border-default)] hover:border-[var(--color-mist)]'
// Invalid (e.g. a required agreement left unticked): the field tier's red
// edge (DESIGN.md §6), on the box's own border. A checked box is valid.
const INVALID = 'bg-transparent border-[var(--text-danger)] hover:border-[var(--text-danger)]'

const Checkbox = forwardRef(function Checkbox(
  { checked = false, onCheckedChange, disabled = false, error = false, label, id, className = '', labelClassName = '', ...rest },
  ref,
) {
  const box = (
    <button
      ref={ref}
      id={id}
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-invalid={error || undefined}
      disabled={disabled}
      onClick={() => onCheckedChange?.(!checked)}
      // A checkbox toggles on Space only (WAI-ARIA); a native button would
      // also fire on Enter.
      onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }}
      className={mergeClassNames(BOX, checked ? CHECKED : error ? INVALID : UNCHECKED, label ? 'mt-0.5' : className)}
      {...rest}
    >
      {checked && <Check size={12} data-icon-exempt="tick" aria-hidden="true" />}
    </button>
  )

  if (!label) return box

  return (
    <label
      className={mergeClassNames(
        'flex items-start gap-3 select-none',
        disabled ? 'cursor-not-allowed' : 'cursor-pointer',
        className,
      )}
    >
      {box}
      <span
        // labelClassName replaces the default colour (one class per
        // property); disabled dims the whole label instead of recolouring it.
        className={mergeClassNames(
          'text-body',
          labelClassName || 'text-[var(--text-primary)]',
          disabled ? 'opacity-40' : '',
        )}
      >{label}</span>
    </label>
  )
})

export default Checkbox
