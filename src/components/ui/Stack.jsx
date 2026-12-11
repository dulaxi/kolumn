import { forwardRef } from 'react'

function mergeClassNames(...parts) {
  return parts.filter(Boolean).join(' ')
}

// Layout rhythm from the --gap-* scale (8 / 12 / 16 / 28 / 40px, index.css
// :root). Literal class strings so Tailwind's scanner sees each one.
const GAP = {
  xs: 'gap-[var(--gap-xs)]',
  sm: 'gap-[var(--gap-sm)]',
  md: 'gap-[var(--gap-md)]',
  lg: 'gap-[var(--gap-lg)]',
  xl: 'gap-[var(--gap-xl)]',
}

/** Stack — a column of children spaced by a --gap-* step. */
export const Stack = forwardRef(function Stack(
  { gap = 'md', as: Tag = 'div', className = '', children, ...rest },
  ref,
) {
  return (
    <Tag ref={ref} className={mergeClassNames('flex flex-col', GAP[gap] || GAP.md, className)} {...rest}>
      {children}
    </Tag>
  )
})

/** Row — the same, horizontal and vertically centred. */
export const Row = forwardRef(function Row(
  { gap = 'md', as: Tag = 'div', className = '', children, ...rest },
  ref,
) {
  return (
    <Tag ref={ref} className={mergeClassNames('flex flex-row items-center', GAP[gap] || GAP.md, className)} {...rest}>
      {children}
    </Tag>
  )
})

export default Stack
