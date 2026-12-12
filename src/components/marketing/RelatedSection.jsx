import MarketingSection from './MarketingSection'
import { relatedGridCols } from './relatedGrid'
import { cn } from '../../utils/cn'

// "More like this" at the foot of a detail page, before the closing band
// (DESIGN.md §9, owner pick 2026-12-12): one heading style everywhere
// (`text-page-title`, heading face, left) and the grid from
// relatedGridCols(count). Renders nothing when there is nothing related.
export default function RelatedSection({ title, count, padTop = false, children }) {
  if (!count) return null
  return (
    <MarketingSection padTop={padTop}>
      <h2 className="font-heading font-[425] text-page-title tracking-tight text-[var(--text-primary)] mb-8">{title}</h2>
      <div className={cn('grid gap-6', relatedGridCols(count))}>{children}</div>
    </MarketingSection>
  )
}
