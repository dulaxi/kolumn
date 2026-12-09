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

// Hover follows claude.com (DESIGN.md → Buttons): solid fills never change
// colour; they grow a 2px ring of their own colour. Secondary draws its
// border as a 1px ring so hover can step it out (1px page gap + 1px mist)
// without shifting layout. Secondary also steps its fill (--fill-secondary -> -hover); ghost has no
// edge, so it keeps a fill hover only.
const VARIANTS = {
  primary:
    'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] ' +
    'shadow-[0_0_0_0_var(--btn-primary-bg)] hover:shadow-[0_0_0_2px_var(--btn-primary-bg)]',
  secondary:
    'bg-[var(--fill-secondary)] text-[var(--text-primary)] hover:bg-[var(--fill-secondary-hover)] ' +
    'shadow-[0_0_0_1px_var(--color-sand)] hover:shadow-[0_0_0_1px_var(--surface-page),0_0_0_2px_var(--color-mist)]',
  ghost:
    'bg-transparent text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)] focus-visible:shadow-[var(--focus-halo)]',
  destructive:
    'bg-[var(--color-red)] text-[var(--text-on-fill)] ' +
    'shadow-[0_0_0_0_var(--color-red)] hover:shadow-[0_0_0_2px_var(--color-red)]',
}

// Each size owns its font weight: two weight classes on one element resolve
// by stylesheet order, not class order, so a base font-medium silently beat
// sm's 450 (found 2026-12-09).
// Sizes follow claude.com (DESIGN.md → Radius / Buttons): 28 / 36 / 40px
// tall, 8px radius at every size.
const SIZES = {
  sm: 'h-7 px-2.5 text-sm font-[450] gap-1.5 rounded-lg',
  md: 'h-9 px-3.5 text-[13px] font-medium gap-1.5 rounded-lg',
  lg: 'h-10 px-5 text-sm font-medium gap-2 rounded-lg',
  xl: 'h-10 px-5 text-base font-medium gap-2 rounded-lg',
  // Marketing call to action (heroes, plan cards, closing bands): claude.com's
  // 40px button with 17px w500 text and 24px sides (DESIGN.md §9).
  cta: 'h-10 px-6 text-[17px] font-medium gap-2 rounded-lg',
  'icon-sm': 'h-7 w-7 p-0 text-xs font-medium rounded-lg',
  'icon-md': 'h-9 w-9 p-0 font-medium rounded-lg',
  'icon-lg': 'h-10 w-10 p-0 font-medium rounded-lg',
}

// Focus: a real outline (survives forced-colors mode, unlike a ring drawn
// with box-shadow), 2px in --fill-accent (blue), 4px off. Ghost has no shadow of its own, so
// it also takes the --focus-halo glow; the other variants already carry a
// hover shadow, so they keep the outline alone.
// The box-shadow hover transition is DESIGN.md's named motion exception.
const BASE =
  'inline-flex items-center justify-center select-none cursor-pointer ' +
  'transition-[color,background-color,box-shadow,transform] duration-200 ease-in-out ' +
  'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--fill-accent)] ' +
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
