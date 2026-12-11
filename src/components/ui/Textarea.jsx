import { forwardRef, useCallback, useLayoutEffect, useRef } from 'react'

function mergeClassNames(...parts) {
  return parts.filter(Boolean).join(' ')
}

// Input's rules (Input.jsx, DESIGN.md §4/§6), for more than one line: one
// class per property per variant, the blue focus border + halo only on a
// valid field, and an error border that survives focus.
// Text colour and size live in the variant, not BASE: `bare` takes the
// caller's (one class per property, as in Input).
const BASE =
  'block w-full placeholder:text-[var(--text-faint)] ' +
  'resize-none outline-none transition-colors duration-[var(--dur-hover)] ease-hover ' +
  'disabled:opacity-40 disabled:cursor-not-allowed'

const FOCUS = 'focus:border-[var(--fill-accent)] focus:shadow-[var(--focus-halo)]'
const ERROR =
  'border-[var(--text-danger)] hover:border-[var(--text-danger)] focus:border-[var(--text-danger)] focus:shadow-[var(--focus-halo-danger)]'

// Each variant: [box, rest border]. `default` and `filled` are the same
// field today, as Input's are: claude.ai's 14px field on --fill-field with
// no border until focus. `bare` is the inline editor's field (DESIGN.md §5:
// "Inline edit fields (search, card editor, rename) stay bare by design") —
// no box, no fill, no focus border; the caller sets its type.
const FIELD = [
  'border px-3 py-1.5 text-body text-[var(--text-primary)] rounded-lg bg-[var(--fill-field)]',
  'border-transparent',
]
const VARIANTS = {
  default: FIELD,
  filled: FIELD,
  bare: ['border-0 p-0 bg-transparent', ''],
}

function setRefs(...refs) {
  return (node) => {
    for (const r of refs) {
      if (typeof r === 'function') r(node)
      else if (r) r.current = node
    }
  }
}

const Textarea = forwardRef(function Textarea(
  { variant = 'default', error = false, autoGrow = false, className = '', onInput, value, ...rest },
  ref,
) {
  const own = useRef(null)
  const [box, restBorder] = VARIANTS[variant] || VARIANTS.default
  const bare = variant === 'bare'

  // Grow to fit: reset to the `rows` height, then take the content's. The
  // caller owns overflow: overflow-hidden for an uncapped field, or
  // max-h-* with overflow-y-auto to cap it and scroll.
  const grow = useCallback(() => {
    const el = own.current
    if (!autoGrow || !el) return
    // scrollHeight leaves out the border; border-box height includes it.
    const border = el.offsetHeight - el.clientHeight
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + border}px`
  }, [autoGrow])

  useLayoutEffect(() => { grow() }, [grow, value])

  return (
    <textarea
      ref={setRefs(own, ref)}
      value={value}
      onInput={(e) => { grow(); onInput?.(e) }}
      aria-invalid={error || undefined}
      className={mergeClassNames(
        BASE,
        box,
        bare ? '' : error ? ERROR : `${restBorder} ${FOCUS}`,
        className,
      )}
      {...rest}
    />
  )
})

export default Textarea
