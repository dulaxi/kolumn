import { useEffect, useState } from 'react'
import { ArrowDown } from '@phosphor-icons/react'
import { OVERLAY_EXIT_MS } from '../../constants/motion'

function mergeClassNames(...parts) {
  return parts.filter(Boolean).join(' ')
}

// claude.ai's "jump to latest" (measured 2026-12-10): a 36px round button
// floating over a feed — page-ish surface, 1px ring, soft shadow. Kolumn's
// floating surface is the menu's: --surface-popover with --overlay-ring +
// --shadow-overlay. A page rest hovers to --surface-raised (DESIGN.md §1).
// Fades with the overlay tokens; the fade classes sit in both reduced-motion
// lists in index.css. Presentational: the caller decides `visible` and
// positions it (e.g. `absolute bottom-4 left-1/2 -translate-x-1/2`).
const BASE =
  'size-9 shrink-0 grid place-items-center rounded-full cursor-pointer ' +
  'bg-[var(--surface-popover)] hover:bg-[var(--surface-raised)] text-[var(--text-primary)] ' +
  'shadow-[var(--overlay-ring),var(--shadow-overlay)] transition-colors duration-[var(--dur-hover)] ease-hover ' +
  'focus-visible:outline-1 focus-visible:outline-offset-0 focus-visible:outline-[var(--fill-accent)]'

export default function ScrollToLatest({ visible, onClick, label = 'Jump to latest', className = '', ...rest }) {
  const [rendered, setRendered] = useState(visible)
  const [exiting, setExiting] = useState(false)

  useEffect(() => {
    if (visible) {
      setRendered(true)
      setExiting(false)
      return
    }
    if (!rendered) return
    setExiting(true)
    const t = setTimeout(() => {
      setRendered(false)
      setExiting(false)
    }, OVERLAY_EXIT_MS)
    return () => clearTimeout(t)
  }, [visible, rendered])

  if (!rendered) return null
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      // Exiting: out of the tab order and unclickable for OVERLAY_EXIT_MS,
      // then unmounted. Not aria-hidden: the button may still hold focus,
      // and Chrome blocks aria-hidden on a focused element.
      tabIndex={exiting ? -1 : undefined}
      className={mergeClassNames(
        BASE,
        exiting ? 'animate-fade-out-overlay pointer-events-none' : 'animate-fade-in-overlay',
        className,
      )}
      {...rest}
    >
      <ArrowDown size={20} aria-hidden="true" />
    </button>
  )
}
