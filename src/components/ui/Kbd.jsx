function mergeClassNames(...parts) {
  return parts.filter(Boolean).join(' ')
}

/**
 * Kbd — one key of a keyboard shortcut. The single key-chip style (DESIGN.md
 * §2 "Key chips are one style everywhere", owner's pick 2026-12-09): a 22px
 * `--fill-secondary` chip, 6px radius, 12px sans in `--text-secondary`.
 * Never mono, never mauve, never an outlined box. One chip per key.
 */
export default function Kbd({ children, className = '', ...rest }) {
  return (
    <kbd
      className={mergeClassNames(
        'inline-flex h-[22px] min-w-[22px] items-center justify-center px-1.5 rounded-md',
        'bg-[var(--fill-secondary)] font-sans text-caption text-[var(--text-secondary)]',
        className,
      )}
      {...rest}
    >
      {children}
    </kbd>
  )
}
