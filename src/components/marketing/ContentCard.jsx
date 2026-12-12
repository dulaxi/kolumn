import { Link } from 'react-router-dom'
import { cn } from '../../utils/cn'

// The marketing content card (DESIGN.md §9 Cards, owner pick 2026-12-12):
// 24px corners, 1px --border-default, --surface-card, `p-6 sm:p-8`; title
// `text-heading` in the heading face, copy `text-mk-copy`. Only a card that
// is a link hovers (to --surface-raised, --dur-hover-long) and shows the
// trailing "label →".
const CARD_SHELL = 'rounded-3xl border border-[var(--border-default)] bg-[var(--surface-card)] flex flex-col'
export const CONTENT_CARD = `${CARD_SHELL} p-6 sm:p-8`
// A content card with a picture well on top (PostCard, StoryCard,
// TutorialCard): the same shell, the well flush to the edge, the text in
// MEDIA_CARD_BODY at the content-card padding.
export const MEDIA_CARD = `${CARD_SHELL} overflow-hidden`
export const MEDIA_CARD_BODY = 'p-6 sm:p-8 flex flex-col gap-2 flex-1'
export const CONTENT_CARD_LINK =
  'group hover:bg-[var(--surface-raised)] transition-colors duration-(--dur-hover-long) ' +
  'focus-visible:outline-1 focus-visible:outline-offset-0 focus-visible:outline-[var(--border-focus)] focus-visible:shadow-[var(--focus-halo)]'
export const CARD_TITLE = 'font-heading font-[425] text-heading text-[var(--text-primary)]'
export const CARD_COPY = 'text-mk-copy text-[var(--text-secondary)]'

export default function ContentCard({ to, href, icon, title, body, linkLabel, headingAs: Heading = 'h3', className, children }) {
  const inner = (
    <>
      {icon && <span className="mb-4 flex text-[var(--text-secondary)]">{icon}</span>}
      <Heading className={cn(CARD_TITLE, 'mb-1.5')}>{title}</Heading>
      {body && <p className={cn(CARD_COPY, 'flex-1')}>{body}</p>}
      {children}
      {(to || href) && linkLabel && (
        <span className="mt-4 text-body font-medium text-[var(--text-primary)] group-hover:underline underline-offset-2">
          {linkLabel} →
        </span>
      )}
    </>
  )
  // `href` for an in-page anchor or an outside page; `to` for a route.
  if (href) {
    return (
      <a href={href} className={cn(CONTENT_CARD, CONTENT_CARD_LINK, className)}>
        {inner}
      </a>
    )
  }
  if (!to) return <div className={cn(CONTENT_CARD, className)}>{inner}</div>
  return (
    <Link to={to} className={cn(CONTENT_CARD, CONTENT_CARD_LINK, className)}>
      {inner}
    </Link>
  )
}
