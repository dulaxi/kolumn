import { forwardRef, cloneElement, isValidElement } from 'react'
import LetterWave from './LetterWave'
import { cn } from '../../utils/cn'

function Slot({ children, className, style, ...slotProps }) {
  if (!isValidElement(children)) return null
  const childProps = children.props || {}
  return cloneElement(children, {
    ...slotProps,
    ...childProps,
    className: cn(className, childProps.className),
    style: { ...style, ...childProps.style },
  })
}

// Hover follows claude.ai (parity audit, 2026-12-09, DESIGN.md → Buttons):
// a solid fill steps to its hover shade and never grows a ring (a ring read
// as a size change and as a second focus outline). Secondary is fill only —
// its 1px sand edge went with the input borders, so filled controls sit
// together. Ghost gets a fill on hover. Held down, every fill darkens a
// step (pick 15, 2026-12-10) — claude.ai's pressed feel, no size wobble.
// Destructive focus is red, not blue (pick 13): a 1px --text-danger ring
// 1px out, so it shows against the red fill, and the danger halo.
const VARIANTS = {
  primary:
    'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] hover:bg-[var(--btn-primary-hover)] active:bg-[var(--btn-primary-active)]',
  secondary:
    'bg-[var(--fill-secondary)] text-[var(--text-primary)] hover:bg-[var(--fill-secondary-hover)] active:bg-[var(--fill-secondary-active)]',
  ghost:
    'bg-transparent text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)] active:bg-[var(--fill-secondary)]',
  destructive:
    'bg-[var(--color-red)] text-[var(--text-on-fill)] hover:bg-[var(--color-red-dark)] active:bg-[var(--btn-destructive-active)]',
}

// Ring colour, offset and halo per variant, never in BASE as well: two
// classes for one property resolve by stylesheet order, not class order.
const FOCUS_ACCENT =
  'focus-visible:outline-offset-0 focus-visible:outline-[var(--fill-accent)] focus-visible:shadow-[var(--focus-halo)]'
const FOCUS_DANGER =
  'focus-visible:outline-offset-1 focus-visible:outline-[var(--text-danger)] focus-visible:shadow-[var(--focus-halo-danger)]'

// Each size owns its font weight: two weight classes on one element resolve
// by stylesheet order, not class order, so a base font-medium silently beat
// sm's 450 (found 2026-12-09).
// Sizes follow claude.ai: 28 / 40px tall, 8px radius at every size. claude.ai
// has no 36px button, so the default `md` is the 28px row button (parity
// audit, 2026-12-09); `sm` stays as its explicit name.
const SIZES = {
  sm: 'h-control px-2.5 text-body font-[450] gap-1.5 rounded-lg',
  md: 'h-control px-2.5 text-body font-[450] gap-1.5 rounded-lg',
  // claude.ai's large button (pick 14): 16px sides, 10px corners, 15 / 22.
  lg: 'h-control-lg px-4 text-prose font-medium gap-2 rounded-field',
  xl: 'h-control-lg px-5 text-reading font-medium gap-2 rounded-lg',
  // Marketing call to action (heroes, plan cards, closing bands): claude.com's
  // 40px button with 17px w500 text and 24px sides (DESIGN.md §9).
  cta: 'h-control-lg px-6 text-reading font-medium gap-2 rounded-lg',
  // Marketing in-page action (pricing, features, support, connectors): the
  // 36px button those pages were designed with before `md` became 28px.
  marketing: 'h-9 px-3.5 text-footnote leading-[inherit] font-medium gap-1.5 rounded-lg',
  // Marketing nav bar (Sign in / Get started / Open Kolumn): claude.com's
  // 36px nav button, 16px sides, 15px w500 (DESIGN.md §9 Nav). 36, not 40:
  // the bar's height (--mk-nav-h) is its padding plus this.
  nav: 'h-9 px-4 text-prose font-medium gap-1.5 rounded-lg',
  // claude.ai's composer controls row (measured 2026-12-12): 24px, 6px
  // corners, 13px. The drawn button is 24px; an invisible 2px ring brings
  // the hit area to the 28px tap minimum (DESIGN.md Tap targets).
  xs: 'relative h-control-xs px-2 text-footnote font-[450] gap-1 rounded-md after:absolute after:-inset-0.5',
  'icon-xs': 'relative size-control-xs p-0 font-medium rounded-md after:absolute after:-inset-0.5',
  'icon-sm': 'h-control w-control p-0 text-caption font-medium rounded-lg',
  'icon-md': 'h-9 w-9 p-0 font-medium rounded-lg',
  'icon-lg': 'h-control-lg w-control-lg p-0 font-medium rounded-lg',
}

// Focus: claude.ai's flush ring — a 1px --fill-accent outline on the edge
// plus the --focus-halo glow, the same focus a text field shows. Drawn as an
// outline (not a box-shadow ring) because an outline survives forced-colors
// mode. Was a 2px outline 4px off (until 2026-12-09).
// Hover runs claude.ai's 60ms easeOutQuart on colour only (pick 16; was
// 200ms ease-in-out). Disabled is 40% (pick 17; was 50%).
const BASE =
  'inline-flex items-center justify-center select-none cursor-pointer ' +
  'transition-[color,background-color] duration-[var(--dur-hover)] ease-hover ' +
  'focus-visible:outline-1 ' +
  'disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none'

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
  const classes = cn(
    BASE,
    VARIANTS[variant] || VARIANTS.primary,
    variant === 'destructive' ? FOCUS_DANGER : FOCUS_ACCENT,
    SIZES[size] || SIZES.md,
    loading ? 'pointer-events-none' : '',
    className,
  )

  // While loading, the button stays at full strength (the inline
  // opacity beats BASE's disabled:opacity-40) and only the label's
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
