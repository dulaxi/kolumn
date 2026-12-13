import { cn } from '../../utils/cn'

// claude.ai's "Preview" badge (DESIGN.md §2): 11px w500 in an 18px pill,
// sentence case in the body face. For text rows — a badge on an icon is a
// dot, not a count.
const TONES = {
  neutral: 'bg-[var(--fill-secondary)] text-[var(--text-secondary)]',
  // The blue upsell accent (DESIGN.md §1: blue = links and upsell).
  accent: 'bg-[var(--label-blue-bg)] text-[var(--text-accent)]',
  // "You are here" (the current session): mauve-cream, the selected/current colour.
  current: 'bg-[var(--color-mauve-cream)] text-[var(--text-secondary)]',
}

export default function Badge({ tone = 'neutral', className = '', children, ...rest }) {
  return (
    <span
      className={cn(
        'inline-flex h-[18px] min-w-[18px] items-center justify-center px-1.5 rounded-full',
        'font-sans text-micro font-medium whitespace-nowrap',
        TONES[tone] || TONES.neutral,
        className,
      )}
      {...rest}
    >
      {children}
    </span>
  )
}
