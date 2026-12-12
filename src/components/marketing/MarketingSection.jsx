import Eyebrow from './Eyebrow'
import { cn } from '../../utils/cn'

// One marketing section (DESIGN.md §9): the page container, `--section-gap`
// below it. `band` puts it on the full-bleed --surface-raised tint and pads
// both ends; `padTop` pads the top too (the section right after a band).
// Anchored sections land below the sticky nav (scroll-margin --mk-nav-h).
export default function MarketingSection({ as: Tag = 'section', band = false, padTop = false, className, children, ...rest }) {
  return (
    <Tag
      className={cn(
        'page-container scroll-mt-(--mk-nav-h)',
        band ? 'band py-(--section-gap)' : padTop ? 'py-(--section-gap)' : 'pb-(--section-gap)',
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  )
}

// A section's h2 with its optional eyebrow and lead: h2 `text-mk-section`,
// lead `text-mk-lead` (§9 Running text). Centred by default.
export function SectionHeading({ title, lead, eyebrow, align = 'center', className, id }) {
  const centered = align === 'center'
  return (
    <div className={cn('mb-12', centered && 'text-center max-w-3xl mx-auto', className)}>
      {eyebrow && <Eyebrow className="mb-2">{eyebrow}</Eyebrow>}
      <h2 id={id} className="font-heading font-[425] text-mk-section tracking-tight text-[var(--text-primary)]">
        {title}
      </h2>
      {lead && (
        <p className={cn('mt-3 text-mk-lead text-[var(--text-secondary)] max-w-2xl', centered && 'mx-auto')}>{lead}</p>
      )}
    </div>
  )
}
