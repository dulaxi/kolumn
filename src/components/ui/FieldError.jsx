/**
 * FieldError — one input's validation message. claude.ai marks an invalid
 * field with a red border only; we keep a short line under it so the reason
 * is readable (DESIGN.md §6, 2026-12-09): 13px body sans in --text-danger,
 * no icon. Pairs with the input's own `error` border.
 */
export default function FieldError({ children, className = '', ...rest }) {
  if (!children) return null
  return (
    <p
      role="alert"
      className={`text-footnote leading-[18px] text-[var(--text-danger)] mt-1.5 ${className}`}
      {...rest}
    >
      {children}
    </p>
  )
}
