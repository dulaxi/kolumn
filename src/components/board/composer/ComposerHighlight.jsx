import { forwardRef } from 'react'
import { cn } from '../../../utils/cn'

// How each token kind looks. Colour grammar: blue = Kolumn understood it
// (dates, #labels, !priority, commands); mauve-cream = you picked it (card mentions);
// neutral fill = people and sections. Backgrounds are box-shadow spread +
// radius, never padding or margin, so the mirror's glyphs stay exactly where
// the textarea's are. Commands stay in the sans face for the same reason.
const PILL = 'rounded-md shadow-[0_0_0_2px_var(--pill-bg)]'
const TOKEN_CLASS = {
  date: 'text-[var(--text-accent)]',
  label: 'text-[var(--text-accent)]',
  priority: 'text-[var(--text-accent)]',
  command: `text-[var(--text-accent)] bg-[var(--label-blue-bg)] [--pill-bg:var(--label-blue-bg)] ${PILL}`,
  card: `text-[var(--text-primary)] bg-[var(--color-mauve-cream)] [--pill-bg:var(--color-mauve-cream)] ${PILL}`,
  person: `text-[var(--text-primary)] bg-[var(--fill-secondary)] [--pill-bg:var(--fill-secondary)] ${PILL}`,
  section: `text-[var(--text-primary)] bg-[var(--fill-secondary)] [--pill-bg:var(--fill-secondary)] ${PILL}`,
}

// The mirror under the composer's textarea: the same text, glyph for glyph,
// with the parts Kolumn understood in colour. The textarea above it is
// transparent, so the caret and selection are real and the colour comes from
// here. `className` must carry exactly the textarea's metrics (BoardComposer
// passes the shared field classes).
const ComposerHighlight = forwardRef(function ComposerHighlight({ text, tokens, className }, ref) {
  const parts = []
  let cursor = 0
  for (const t of tokens) {
    if (t.start > cursor) parts.push(text.slice(cursor, t.start))
    parts.push(
      <span key={t.start} data-token={t.kind} className={TOKEN_CLASS[t.kind] || TOKEN_CLASS.date}>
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
