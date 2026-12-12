import { cn } from '../../../utils/cn'

/**
 * Kolumn's reply, in the bar where the question was: one line, truncated.
 * It lies over the empty textarea, so typing a follow-up simply replaces it.
 */
export default function AnswerLine({ text, className }) {
  return (
    <div
      role="status"
      className={cn(className, 'absolute inset-0 pointer-events-none truncate whitespace-nowrap text-prose text-[var(--text-primary)]')}
    >
      {text}
    </div>
  )
}
