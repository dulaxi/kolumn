import { Link } from 'react-router-dom'
import { cn } from '../../utils/cn'

// The marketing content card (DESIGN.md §9 Cards, owner pick 2026-12-12):
// 24px corners, 1px --border-default, --surface-card, `p-6 sm:p-8`; title
// `text-heading` in the heading face, copy `text-mk-copy`. Only a card that
// is a link hovers (to --surface-raised, --dur-hover-long) and shows the
// trailing "label →".
export const CONTENT_CARD =
  'rounded-3xl border border-[var(--border-default)] bg-[var(--surface-card)] p-6 sm:p-8 flex flex-col'
export const CONTENT_CARD_LINK =
  'group hover:bg-[var(--surface-raised)] transition-colors duration-(--dur-hover-long) ' +
  'focus-visible:outline-1 focus-visible:outline-offset-0 focus-visible:outline-[var(--border-focus)] focus-visible:shadow-[var(--focus-halo)]'
export const CARD_TITLE = 'font-heading font-[425] text-heading text-[var(--text-primary)]'
export const CARD_COPY = 'text-mk-copy text-[var(--text-secondary)]'

export default function ContentCard({ to, icon, title, body, linkLabel, headingAs: Heading = 'h3', className, children }) {
  const inner = (
    <>
      {icon && <span className="mb-4 flex text-[var(--text-secondary)]">{icon}</span>}
      <Heading className={cn(CARD_TITLE, 'mb-1.5')}>{title}</Heading>
      {body && <p className={cn(CARD_COPY, 'flex-1')}>{body}</p>}
      {children}
      {to && linkLabel && (
        <span className="mt-4 text-body font-medium text-[var(--text-primary)] group-hover:underline underline-offset-2">
          {linkLabel} →
        </span>
      )}
    </>
  )
  if (!to) return <div className={cn(CONTENT_CARD, className)}>{inner}</div>
  return (
    <Link to={to} className={cn(CONTENT_CARD, CONTENT_CARD_LINK, className)}>
      {inner}
    </Link>
  )
}
