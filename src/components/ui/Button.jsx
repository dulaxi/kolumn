import { forwardRef, cloneElement, isValidElement } from 'react'
import LetterWave from './LetterWave'

function mergeClassNames(...parts) {
  return parts.filter(Boolean).join(' ')
}

function Slot({ children, className, style, ...slotProps }) {
  if (!isValidElement(children)) return null
  const childProps = children.props || {}
  return cloneElement(children, {
    ...slotProps,
    ...childProps,
    className: mergeClassNames(className, childProps.className),
    style: { ...style, ...childProps.style },
  })
}

// Hover follows claude.ai (parity audit, 2026-12-09, DESIGN.md → Buttons):
// a solid fill steps to its hover shade and never grows a ring (a ring read
// as a size change and as a second focus outline). Secondary is fill only —
// its 1px sand edge went with the input borders, so filled controls sit
// together. Ghost gets a fill on hover.
const VARIANTS = {
  primary:
    'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] hover:bg-[var(--btn-primary-hover)]',
  secondary:
    'bg-[var(--fill-secondary)] text-[var(--text-primary)] hover:bg-[var(--fill-secondary-hover)]',
  ghost:
    'bg-transparent text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)]',
  destructive:
    'bg-[var(--color-red)] text-[var(--text-on-fill)] hover:bg-[var(--color-red-dark)]',
}

// Each size owns its font weight: two weight classes on one element resolve
// by stylesheet order, not class order, so a base font-medium silently beat
// sm's 450 (found 2026-12-09).
// Sizes follow claude.ai: 28 / 40px tall, 8px radius at every size. claude.ai
// has no 36px button, so the default `md` is the 28px row button (parity
// audit, 2026-12-09); `sm` stays as its explicit name.
const SIZES = {
  sm: 'h-control px-2.5 text-body font-[450] gap-1.5 rounded-lg',
  md: 'h-control px-2.5 text-body font-[450] gap-1.5 rounded-lg',
  lg: 'h-control-lg px-5 text-body font-medium gap-2 rounded-lg',
  xl: 'h-control-lg px-5 text-reading font-medium gap-2 rounded-lg',
  // Marketing call to action (heroes, plan cards, closing bands): claude.com's
  // 40px button with 17px w500 text and 24px sides (DESIGN.md §9).
  cta: 'h-control-lg px-6 text-reading font-medium gap-2 rounded-lg',
  // Marketing in-page action (pricing, features, support, connectors): the
  // 36px button those pages were designed with before `md` became 28px.
  marketing: 'h-9 px-3.5 text-footnote leading-[inherit] font-medium gap-1.5 rounded-lg',
  'icon-sm': 'h-control w-control p-0 text-caption font-medium rounded-lg',
  'icon-md': 'h-9 w-9 p-0 font-medium rounded-lg',
  'icon-lg': 'h-control-lg w-control-lg p-0 font-medium rounded-lg',
}

// Focus: claude.ai's flush ring — a 1px --fill-accent outline on the edge
// plus the --focus-halo glow, the same focus a text field shows. Drawn as an
// outline (not a box-shadow ring) because an outline survives forced-colors
// mode. Was a 2px outline 4px off (until 2026-12-09).
const BASE =
  'inline-flex items-center justify-center select-none cursor-pointer ' +
  'transition-[color,background-color,box-shadow,transform] duration-200 ease-in-out ' +
  'focus-visible:outline-1 focus-visible:outline-offset-0 focus-visible:outline-[var(--fill-accent)] focus-visible:shadow-[var(--focus-halo)] ' +
  'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none ' +
  'active:scale-[0.985]'

const Button = forwardRef(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    loadingText,
    disabled = false,
    asChild = false,
    type,
    className = '',
    style: styleProp,
    children,
    ...rest
  },
  ref,
) {
  const classes = mergeClassNames(
    BASE,
    VARIANTS[variant] || VARIANTS.primary,
    SIZES[size] || SIZES.md,
    loading ? 'pointer-events-none' : '',
    className,
  )

  // While loading, the button stays at full strength (the inline
  // opacity beats BASE's disabled:opacity-50) and only the label's
  // resting letters dim — the LetterWave brightens them as it passes.
  // Screen readers get the plain label; the wave spans are aria-hidden.
  const loadingLabel = loadingText ?? children
  const content = loading ? (
    typeof loadingLabel === 'string' ? (
      <>
        <span className="sr-only">{loadingLabel}</span>
        <LetterWave text={loadingLabel} />
      </>
    ) : (
      <span>{loadingLabel}</span>
    )
  ) : (
    children
  )
  const style = loading ? { opacity: 1, ...styleProp } : styleProp

  if (asChild) {
    return (
      <Slot
        ref={ref}
        className={classes}
        style={style}
        aria-disabled={disabled || loading || undefined}
        aria-busy={loading || undefined}
        {...rest}
      >
        {content}
      </Slot>
    )
  }

  return (
    <button
      ref={ref}
      type={type ?? 'button'}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={classes}
      style={style}
      {...rest}
    >
      {content}
    </button>
  )
})

export default Button
