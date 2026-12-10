import { useRef } from 'react'

function mergeClassNames(...parts) {
  return parts.filter(Boolean).join(' ')
}

// claude.ai's underline tabs (Recents, Artifacts, Scheduled — measured
// 2026-12-10): 28px, 12px sides, 14px w450, 8px top corners, 2px apart.
// Selected = primary text over a 2px ink underline as wide as the label;
// no fill. Idle = secondary text, primary on hover. Focus is the blue flush
// ring (DESIGN.md §5), never the selected look.
const TAB =
  'relative h-control px-3 flex items-center rounded-t-lg text-body font-[450] whitespace-nowrap ' +
  'cursor-pointer select-none transition-colors duration-[var(--dur-hover)] ease-hover ' +
  'focus-visible:outline-1 focus-visible:outline-offset-0 focus-visible:outline-[var(--fill-accent)] focus-visible:shadow-[var(--focus-halo)]'

/**
 * Tabs — page-level filters (Active · Shared · Archived). A tablist with a
 * roving tabindex: only the current tab is a tab stop; ← → move and select
 * (wrapping), Home / End jump. The panels are the caller's.
 */
export default function Tabs({ value, onValueChange, items = [], ariaLabel, className = '', ...rest }) {
  const refs = useRef({})
  const index = items.findIndex((it) => it.value === value)

  const go = (i) => {
    const next = items[i]
    if (!next) return
    onValueChange?.(next.value)
    refs.current[next.value]?.focus()
  }

  const onKeyDown = (e) => {
    const last = items.length - 1
    const from = index < 0 ? 0 : index
    let to = null
    if (e.key === 'ArrowRight') to = from === last ? 0 : from + 1
    else if (e.key === 'ArrowLeft') to = from === 0 ? last : from - 1
    else if (e.key === 'Home') to = 0
    else if (e.key === 'End') to = last
    if (to === null) return
    e.preventDefault()
    go(to)
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      className={mergeClassNames('flex items-end gap-0.5', className)}
      {...rest}
    >
      {items.map((it, i) => {
        const selected = it.value === value
        const stop = selected || (index < 0 && i === 0)
        return (
          <button
            key={it.value}
            ref={(el) => { refs.current[it.value] = el }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={stop ? 0 : -1}
            onClick={() => onValueChange?.(it.value)}
            className={mergeClassNames(
              TAB,
              selected
                ? 'text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            )}
          >
            {it.label}
            {it.count != null && (
              <span className="ml-1.5 tabular-nums text-[var(--text-secondary)]">{it.count}</span>
            )}
            {selected && (
              <span data-tab-underline aria-hidden="true" className="absolute inset-x-3 bottom-0 h-0.5 bg-[var(--ink)]" />
            )}
          </button>
        )
      })}
    </div>
  )
}
