import { cn } from '../../utils/cn'

// The marketing eyebrow: the small label above an h1 or an h2 (DESIGN.md §9,
// owner pick 2026-12-12, marketing pass). One style everywhere: JetBrains
// Mono capitals at caption size, --text-secondary, `tracking-eyebrow`.
export default function Eyebrow({ as: Tag = 'p', className, children, ...rest }) {
  return (
    <Tag
      className={cn('font-mono text-caption uppercase tracking-eyebrow text-[var(--text-secondary)]', className)}
      {...rest}
    >
      {children}
    </Tag>
  )
}
