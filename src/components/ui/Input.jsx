import { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from 'react'

function mergeClassNames(...parts) {
  return parts.filter(Boolean).join(' ')
}

// Fill, border colour and radius live in each variant, never in BASE: two
// classes setting the same property are resolved by Tailwind's stylesheet
// order, not by the order here — a variant's bg in addition to BASE's lost
// silently (until 2026-12-08 the "filled" fields were opaque).
const BASE =
  'w-full text-footnote text-[var(--text-primary)] placeholder:text-[var(--text-faint)] border ' +
  'transition-colors duration-[var(--dur-hover)] ease-hover outline-none ' +
  'disabled:opacity-40 disabled:cursor-not-allowed'

// The blue focus border joins only a valid field. When it sat in BASE an
// invalid field carried both focus borders and the stylesheet's order
// picked blue, so the error vanished the moment you clicked in to fix it
// (found 2026-12-09). claude.ai keeps the red ring while focused.
const FOCUS = 'focus:border-[var(--fill-accent)] focus:shadow-[var(--focus-halo)]'

// Each variant: [box, rest border]. The rest border is dropped when `error`
// draws its danger one, for the same one-class-per-property reason.
// Default — claude.ai's text field (parity audit, 2026-12-09): 28px, 14px
// text, the --fill-field fill and no border at rest. Focus draws the 1px
// --fill-accent border + halo.
const SIZE = ['h-control px-3 !text-body rounded-lg bg-[var(--fill-field)]', 'border-transparent']

// `bordered` — the pre-sign-in forms (landing sign-up, onboarding, password
// pages, upgrade): the 36px white field with a 1px border. Those pages are
// their own family, and claude.ai's own sign-in fields are not 28px.
const BORDERED = [
  'h-9 px-3 rounded-lg bg-[var(--surface-card)]',
  'border-[var(--border-default)] hover:border-[var(--color-mist)]',
]

// `filled` — claude.ai's settings control (2026-12-07): 28px, 14px text, a
// field fill instead of a border; focus still draws the 1px
// --fill-accent border + halo.
const FILLED = ['h-control px-3 !text-body rounded-lg bg-[var(--fill-field)]', 'border-transparent']

// `large` — claude.ai's dialog name field ("New project", measured
// 2026-12-08): 40px, 15px text, 10px radius, the same field fill as
// `filled`. For a dialog's one primary field; the rest stay `filled`.
const LARGE = ['h-control-lg px-4 !text-prose rounded-field bg-[var(--fill-field)]', 'border-transparent']

// An invalid field keeps its red border while focused and gains the red
// halo (pick 13, 2026-12-10; it had no halo).
const ERROR =
  'border-[var(--text-danger)] hover:border-[var(--text-danger)] focus:border-[var(--text-danger)] focus:shadow-[var(--focus-halo-danger)]'

function setRefs(...refs) {
  return (node) => {
    for (const r of refs) {
      if (typeof r === 'function') r(node)
      else if (r) r.current = node
    }
  }
}

// Shake on an invalid submit (pick 12, 2026-12-10): the field moves ±4px
// once (.animate-shake, --dur-shake) when it turns invalid, and again on
// every submit of its form that leaves it invalid. CSS-driven, so both
// reduced-motion triggers switch it off (index.css lists); `ui/` can't read
// the settings store, so there is no JS check to make.
function useShake(inputRef, error) {
  const [shaking, setShaking] = useState(false)
  const errorRef = useRef(error)
  const frame = useRef(0)
  const shake = useCallback(() => {
    // Off, then on in the next frame, so a shake already running restarts.
    setShaking(false)
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => setShaking(true))
  }, [])

  useEffect(() => {
    const was = errorRef.current
    errorRef.current = error
    if (error && !was) shake()
  }, [error, shake])

  useEffect(() => {
    const form = inputRef.current?.form
    if (!form) return undefined
    // The form's own submit handler runs after this listener and sets the
    // error; read it once React has committed.
    const onSubmit = () => requestAnimationFrame(() => { if (errorRef.current) shake() })
    form.addEventListener('submit', onSubmit)
    return () => form.removeEventListener('submit', onSubmit)
  }, [inputRef, shake])

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  return { className: shaking ? 'animate-shake' : '', onAnimationEnd: () => setShaking(false) }
}

const Input = forwardRef(function Input(
  { error = false, variant = 'default', leadingIcon, className = '', wrapperClassName = '', type = 'text', onAnimationEnd, ...rest },
  ref,
) {
  const innerRef = useRef(null)
  const shake = useShake(innerRef, error)
  const [box, restBorder] =
    variant === 'filled' ? FILLED : variant === 'large' ? LARGE : variant === 'bordered' ? BORDERED : SIZE
  const inputClasses = mergeClassNames(
    BASE,
    box,
    error ? ERROR : `${restBorder} ${FOCUS}`,
    leadingIcon ? 'pl-9' : '',
    leadingIcon ? '' : shake.className,
    className,
  )
  // Stable across renders, so React doesn't detach and reattach the ref each time.
  const setRef = useMemo(() => setRefs(innerRef, ref), [ref])

  // Note: wrapperClassName only applies in the leadingIcon branch below —
  // without an icon there is no wrapper to put it on and the prop is silently
  // dropped. That has bitten a caller trying to size a field with it. If you
  // need a width, put it on the input via className, or wrap the field
  // yourself at the call site.
  if (leadingIcon) {
    return (
      <div className={mergeClassNames('relative', shake.className, wrapperClassName)} onAnimationEnd={shake.onAnimationEnd}>
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none flex items-center justify-center">
          {leadingIcon}
        </span>
        <input ref={setRef} type={type} className={inputClasses} onAnimationEnd={onAnimationEnd} {...rest} />
      </div>
    )
  }

  // A caller's onAnimationEnd runs as well as the shake reset, never instead
  // of it (otherwise animate-shake would stick and never replay).
  const handleAnimationEnd = (e) => {
    shake.onAnimationEnd(e)
    onAnimationEnd?.(e)
  }
  return <input ref={setRef} type={type} className={inputClasses} {...rest} onAnimationEnd={handleAnimationEnd} />
})

export default Input
