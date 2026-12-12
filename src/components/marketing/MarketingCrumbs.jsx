import Breadcrumb from '../ui/Breadcrumb'
import { cn } from '../../utils/cn'

// The detail-page breadcrumb (DESIGN.md §9, owner pick 2026-12-12):
// "Section / Page" in mono caption, router links, the current page last.
// It is ui/Breadcrumb restyled, not a second implementation.
export default function MarketingCrumbs({ items, className }) {
  return <Breadcrumb items={items} className={cn('flex font-mono text-caption', className)} />
}
