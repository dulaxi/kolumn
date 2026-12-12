import { formatDistanceToNow } from 'date-fns'

// One chat in a list, claude.ai's Recents (measured 2026-12-09): one 14px
// line, the relative date right-aligned in secondary ink, a hairline under
// the row (53px pitch), no icon. Lay rows in a `-mx-3` list so the text sits
// on the title's edge while the hover fill keeps its inset.
//
// `actions` (the Chats page's delete) take the date's place on hover or
// keyboard focus; a row that has them is a <div> (it holds a button), one
// without is itself the button.
const ROW =
  'relative w-full flex items-center gap-3 h-[53px] px-3 rounded-lg text-left shadow-[inset_0_-1px_0_var(--border-default)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer group'

export default function ChatRow({ title, updatedAt, onOpen, actions }) {
  const date = updatedAt ? formatDistanceToNow(new Date(updatedAt), { addSuffix: true }) : ''
  const body = (
    <>
      <span className="flex-1 min-w-0 text-body text-[var(--text-primary)] truncate">{title}</span>
      <span className={`shrink-0 text-body text-[var(--text-secondary)]${actions ? ' group-hover:invisible group-focus-within:invisible' : ''}`}>
        {date}
      </span>
      {actions}
    </>
  )
  if (actions) {
    return <div className={ROW} onClick={onOpen}>{body}</div>
  }
  return <button type="button" className={ROW} onClick={onOpen}>{body}</button>
}
