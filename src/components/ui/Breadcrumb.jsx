import { Link } from 'react-router-dom'
import { cn } from '../../utils/cn'

// claude.ai's project header ("Projects / Klay FM ⋯", measured
// 2026-12-10): 14px, earlier crumbs secondary (primary on hover), "/" in
// secondary, the current page primary. The header's bottom border and right
// tools belong to the caller; `trailing` holds the ⋯ menu at the crumb.
// A crumb is a router `Link` (`to`), a plain `<a>` (`href`), a button
// (`onClick` only) or text. Marketing detail pages render it in mono caption
// through `MarketingCrumbs` (DESIGN.md §9, 2026-12-12).
const CRUMB_ACTION =
  'rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-[var(--dur-hover)] ease-hover cursor-pointer ' +
  'focus-visible:outline-1 focus-visible:outline-offset-0 focus-visible:outline-[var(--fill-accent)] focus-visible:shadow-[var(--focus-halo)]'

export default function Breadcrumb({ items = [], trailing, className = '', ...rest }) {
  const last = items.length - 1
  return (
    <nav aria-label="Breadcrumb" className={cn('min-w-0 text-body', className)} {...rest}>
      <ol className="flex min-w-0 items-center gap-1.5">
        {items.map((it, i) => {
          let node
          if (i === last) {
            node = (
              <span aria-current="page" className="truncate text-[var(--text-primary)]">
                {it.label}
              </span>
            )
          } else if (it.to) {
            node = (
              <Link to={it.to} onClick={it.onClick} className={cn('truncate', CRUMB_ACTION)}>
                {it.label}
              </Link>
            )
          } else if (it.href) {
            node = (
              <a href={it.href} onClick={it.onClick} className={cn('truncate', CRUMB_ACTION)}>
                {it.label}
              </a>
            )
          } else if (it.onClick) {
            node = (
              <button type="button" onClick={it.onClick} className={cn('truncate', CRUMB_ACTION)}>
                {it.label}
              </button>
            )
          } else {
            node = <span className="truncate text-[var(--text-secondary)]">{it.label}</span>
          }
          // The "/" lives inside its crumb's <li> (an <ol> holds only <li>s).
          return (
            <li key={`${i}-${typeof it.label === 'string' ? it.label : ''}`} className={cn('flex min-w-0 items-center gap-1.5', i === last ? '' : 'shrink-0')}>
              {i > 0 && (
                <span data-breadcrumb-sep aria-hidden="true" className="shrink-0 text-[var(--text-secondary)]">
                  /
                </span>
              )}
              {node}
              {i === last && trailing}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
