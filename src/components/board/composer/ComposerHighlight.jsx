import { forwardRef } from 'react'
import { cn } from '../../../utils/cn'

// The mirror under the composer's textarea: the same text, glyph for glyph,
// with the parts Kolumn understood (dates, #labels) in blue. The textarea
// above it is transparent, so the caret and selection are real and the
// colour comes from here. `className` must carry exactly the textarea's
// metrics (BoardComposer passes the shared field classes).
const ComposerHighlight = forwardRef(function ComposerHighlight({ text, tokens, className }, ref) {
  const parts = []
  let cursor = 0
  for (const t of tokens) {
    if (t.start > cursor) parts.push(text.slice(cursor, t.start))
    parts.push(
      <span key={t.start} className="text-[var(--text-accent)]">
        {text.slice(t.start, t.end)}
      </span>,
    )
    cursor = t.end
  }
  parts.push(text.slice(cursor))
  // A trailing newline has no height in a div; a textarea gives it a line.
  if (text.endsWith('\n')) parts.push(' ')

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-composer-highlight
      className={cn(className, 'absolute inset-0 pointer-events-none')}
    >
      {parts}
    </div>
  )
})

export default ComposerHighlight
