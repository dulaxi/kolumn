import { forwardRef } from 'react'

function mergeClassNames(...parts) {
  return parts.filter(Boolean).join(' ')
}

// A panel or tile: 12px radius (DESIGN.md §3 "Panels, tiles"), 1px
// --border-default edges (§4), no resting shadow. Not the kanban card
// (components/board/Card.jsx), which keeps its own 16px surface.
const VARIANTS = {
  // On the page: the card surface with a hairline edge.
  surface: 'bg-[var(--surface-card)] border border-[var(--border-default)]',
  // A raised tile inside a surface: opaque --surface-raised, no edge.
  raised: 'bg-[var(--surface-raised)] border border-transparent',
  // Just the edge — sits on whatever is behind it (info tiles).
  outline: 'bg-transparent border border-[var(--border-default)]',
}

const PADDING = {
  sm: 'p-[var(--pad-md)]',
  md: 'p-[var(--pad-lg)]',
  lg: 'p-[var(--pad-xl)]',
}

const Card = forwardRef(function Card(
  { variant = 'surface', padding = 'md', as: Tag = 'div', className = '', children, ...rest },
  ref,
) {
  return (
    <Tag
      ref={ref}
      className={mergeClassNames('rounded-xl', VARIANTS[variant] || VARIANTS.surface, PADDING[padding] || PADDING.md, className)}
      {...rest}
    >
      {children}
    </Tag>
  )
})

export default Card
