import { forwardRef } from 'react'

function mergeClassNames(...parts) {
  return parts.filter(Boolean).join(' ')
}

// claude.ai's list row (sidebar, Recents, settings lists): 32px min, 8px
// radius, 14px text. Hover is --fill-ghost-hover on a transparent rest;
// selected is --color-mauve-cream and stays so on hover (DESIGN.md §1:
// selected is never a hover colour, never blue). Icons 16px, ink.
const BASE =
  'w-full min-h-8 px-2 py-1 flex items-center gap-2 rounded-lg text-left text-body text-[var(--text-primary)] ' +
  'transition-colors duration-[var(--dur-hover)] ease-hover'

const INTERACTIVE =
  'cursor-pointer select-none ' +
  'focus-visible:outline-1 focus-visible:outline-offset-0 focus-visible:outline-[var(--fill-accent)] focus-visible:shadow-[var(--focus-halo)] ' +
  'disabled:opacity-40 disabled:cursor-not-allowed'

const ListRow = forwardRef(function ListRow(
  { icon, title, description, trailing, onClick, selected = false, className = '', ...rest },
  ref,
) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag
      ref={ref}
      {...(onClick ? { type: 'button', onClick } : {})}
      aria-current={selected ? 'true' : undefined}
      className={mergeClassNames(
        BASE,
        onClick ? INTERACTIVE : '',
        selected
          ? 'bg-[var(--color-mauve-cream)]'
          : onClick
            ? 'hover:bg-[var(--fill-ghost-hover)]'
            : '',
        className,
      )}
      {...rest}
    >
      {icon && (
        <span className="shrink-0 w-4 h-4 flex items-center justify-center text-[var(--text-primary)]">{icon}</span>
      )}
      <span className="flex-1 min-w-0 flex flex-col">
        <span className="truncate">{title}</span>
        {description && <span className="truncate text-caption text-[var(--text-secondary)]">{description}</span>}
      </span>
      {trailing != null && (
        <span className="shrink-0 flex items-center gap-1 text-[var(--text-secondary)]">{trailing}</span>
      )}
    </Tag>
  )
})

export default ListRow
