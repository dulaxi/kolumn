import { Link } from 'react-router-dom'
import { cn } from '../../utils/cn'

// One chat in a list — claude.ai's Library (measured 2026-12-13): a 64px
// row, the title (14px primary) over a detail line (13px secondary: where
// the chat lives · when), no rule between rows, a 16px-radius ghost hover.
// The ⋯ menu sits right after the title; it shows on hover, keyboard focus
// or while open, and always on touch screens. Lay rows in a `-mx-3` list so
// the text sits on the content edge while the hover fill keeps its inset.
//
// The title is the row's one link (or button): its ::after stretches over
// the whole row, so a click anywhere opens the chat, Tab lands on it, and a
// link opens in a new tab with ⌘-click. `menu` (a <Menu>) is lifted above it.
export default function ChatRow({ title, detail, to, onOpen, menu, menuOpen = false }) {
  const opener = cn(
    'min-w-0 truncate text-left text-body text-[var(--text-primary)] outline-none',
    'after:absolute after:inset-0 after:rounded-2xl after:content-[""]',
    'focus-visible:after:outline-1 focus-visible:after:outline-offset-0 focus-visible:after:outline-[var(--fill-accent)] focus-visible:after:shadow-[var(--focus-halo)]',
  )
  return (
    <div
      className={cn(
        'group relative flex flex-col justify-center h-16 px-3 rounded-2xl',
        'transition-colors duration-[var(--dur-hover)] ease-hover hover:bg-[var(--fill-ghost-hover)]',
        menuOpen && 'bg-[var(--fill-ghost-hover)]',
      )}
    >
      <div className="flex items-center min-w-0">
        {to ? (
          <Link to={to} className={opener}>{title}</Link>
        ) : (
          <button type="button" onClick={onOpen} className={opener}>{title}</button>
        )}
        {menu && (
          <span
            className={cn(
              'relative z-[1] shrink-0 ml-1 flex items-center h-5',
              'opacity-0 group-hover:opacity-100 focus-within:opacity-100 [@media(pointer:coarse)]:opacity-100',
              'transition-opacity duration-[var(--dur-hover)] ease-hover',
              menuOpen && 'opacity-100',
            )}
          >
            {menu}
          </span>
        )}
      </div>
      {detail && <span className="truncate text-footnote text-[var(--text-secondary)]">{detail}</span>}
    </div>
  )
}
