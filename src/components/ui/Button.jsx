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

const VARIANTS = {
  primary:
    'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] hover:bg-[var(--btn-primary-hover)]',
  secondary:
    'bg-[var(--color-cream)] text-[var(--text-primary)] border border-[var(--color-sand)] hover:bg-[var(--color-cream-dark)]',
  ghost:
    'bg-transparent text-[var(--text-primary)] hover:bg-[var(--color-cream)]',
  destructive:
    'bg-[var(--color-red)] text-white hover:bg-[var(--color-red-dark)]',
}

// Radius follows claude.ai's size rule (DESIGN.md → Radius): controls under
// 40px tall take 8px, 40px and up take 10px.
const SIZES = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-9 px-3.5 text-[13px] gap-1.5 rounded-lg',
  lg: 'h-11 px-5 text-sm gap-2 rounded-[10px]',
  xl: 'h-11 px-5 text-base gap-2 rounded-[10px]',
  'icon-sm': 'h-8 w-8 p-0 text-xs rounded-lg',
  'icon-md': 'h-9 w-9 p-0 rounded-lg',
  'icon-lg': 'h-11 w-11 p-0 rounded-[10px]',
}

const BASE =
  'inline-flex items-center justify-center font-medium select-none cursor-pointer ' +
  'transition-colors duration-100 ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-lime-dark)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--surface-page)] ' +
  'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none ' +
  'active:translate-y-[0.5px]'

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
