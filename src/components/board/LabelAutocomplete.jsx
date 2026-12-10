import { useState, useMemo, useRef, forwardRef, useImperativeHandle, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { MagnifyingGlass, Plus, Tag } from '@phosphor-icons/react'
import { useBoardStore } from '../../store/boardStore'
import { selectBoardLabels } from '../../store/selectors'
import { LABEL_COLORS, COLOR_DOT_CLASSES } from '../../constants/colors'

function fuzzyScore(text, query) {
  const t = text.toLowerCase()
  const q = query.toLowerCase()
  if (t.startsWith(q)) return 0
  if (t.includes(q)) return 1
  let qi = 0
  for (const ch of t) if (ch === q[qi]) qi++
  return qi === q.length ? 2 : Infinity
}

// Bare inline input (inline card editor). The card dialog passes a 28px
// chip-shaped one so it sits in its property row.
const DEFAULT_INPUT = 'text-caption text-[var(--text-secondary)] lowercase bg-transparent border-none focus:outline-none w-24 placeholder-[var(--text-faint)]'

// The standard menu row (claude.ai's, as Menu.Item): 28px, 14px / 450, ink.
const ROW = 'w-full flex items-center gap-2 h-7 px-2.5 text-body font-[450] rounded-lg text-left text-[var(--text-primary)]'
const DIVIDER = 'h-px bg-[var(--border-subtle)] my-1 mx-2.5'

// `variant="menu"` (the card dialog, owner's pick B2 2026-12-09): the
// caller keeps its + button and passes it as `anchorRef`; the search lives
// inside the panel as the bare menu-with-search row, like the assignee
// picker. New labels take the first colour the board isn't using yet — no
// swatch row; recolour in Manage labels. The default "inline" variant is
// the new-card editor's typed /label field and keeps its swatches.
const LabelAutocomplete = forwardRef(function LabelAutocomplete(
  { boardId, excludeIds = [], onPick, onCreate, onManage, onClose, inputClassName = DEFAULT_INPUT, placeholder = '/label', variant = 'inline', anchorRef },
  ref,
) {
  const isMenu = variant === 'menu'
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState(0)
  const allLabels = useBoardStore(selectBoardLabels(boardId))
  const [pickedColor, setPickedColor] = useState(null)
  const autoColor = useMemo(() => {
    const used = new Set(allLabels.map((l) => l.color))
    return LABEL_COLORS.find((c) => !used.has(c)) || LABEL_COLORS[allLabels.length % LABEL_COLORS.length]
  }, [allLabels])
  const newColor = pickedColor || (isMenu ? autoColor : 'blue')
  const setNewColor = setPickedColor
  const inputRef = useRef(null)

  // The dropdown portals to body (fixed) so the column's scroll container
  // can't clip it and it never runs off the viewport: left is clamped to
  // the screen, and it flips above the input when out of room below.
  const wrapRef = useRef(null)
  const panelRef = useRef(null)
  const [coords, setCoords] = useState(null)
  const PANEL_W = 220

  const updatePosition = useCallback(() => {
    const a = anchorRef?.current || wrapRef.current
    if (!a) return
    const r = a.getBoundingClientRect()
    const gap = 6
    const panelH = panelRef.current?.offsetHeight || 0
    const left = Math.round(Math.min(Math.max(r.left, 8), window.innerWidth - PANEL_W - 8))
    const spaceBelow = window.innerHeight - r.bottom - gap
    const openBottom = panelH <= spaceBelow || spaceBelow >= r.top - gap
    const next = openBottom
      ? { top: Math.round(r.bottom + gap), left }
      : { bottom: Math.round(window.innerHeight - r.top + gap), left }
    // Identity-stable so the every-render re-measure below can't loop.
    setCoords((prev) =>
      prev && prev.top === next.top && prev.bottom === next.bottom && prev.left === next.left ? prev : next
    )
  }, [anchorRef])

  useEffect(() => {
    const onMove = () => updatePosition()
    window.addEventListener('scroll', onMove, true)
    window.addEventListener('resize', onMove)
    return () => {
      window.removeEventListener('scroll', onMove, true)
      window.removeEventListener('resize', onMove)
    }
  }, [updatePosition])

  // Re-measure on every render: typing changes the list, which changes the
  // panel height, which can change the flip decision. Identity-stable
  // setCoords makes this settle instead of looping.
  useEffect(() => { updatePosition() })

  const filtered = useMemo(() => {
    const ex = new Set(excludeIds)
    const visible = allLabels.filter((l) => !ex.has(l.id))
    if (!query.trim()) return visible
    const scored = visible
      .map((l) => ({ l, s: fuzzyScore(l.text, query.trim()) }))
      .filter(({ s }) => s !== Infinity)
      .sort((a, b) => a.s - b.s)
    return scored.map(({ l }) => l)
  }, [allLabels, query, excludeIds])

  const exactMatch = useMemo(
    () => allLabels.find((l) => l.text.toLowerCase() === query.trim().toLowerCase()),
    [allLabels, query],
  )

  // Commit the typed text. `requireQuery` distinguishes Enter (commit
  // the highlighted item even when input is empty) from blur (only
  // commit if the user actually typed — empty blur means "close").
  const commit = ({ requireQuery }) => {
    const q = query.trim()
    if (requireQuery && !q) return false
    if (filtered[highlight]) {
      onPick(filtered[highlight])
      return true
    }
    if (q && !exactMatch) {
      onCreate(q, newColor)
      return true
    }
    return false
  }

  const handleEnter = () => {
    commit({ requireQuery: false })
    setQuery('')
    setHighlight(0)
  }

  // Click-away should feel like Enter: if the user typed something,
  // register it. Otherwise just close the popover.
  const handleBlur = () => {
    if (!commit({ requireQuery: true })) onClose?.()
    setQuery('')
    setHighlight(0)
  }

  // Escape closes just this combobox, not the dialog around it — window
  // capture runs before Modal's document-capture Escape handler.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      e.preventDefault()
      onClose?.()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  // Parent (e.g. useMenuState's outside-click) can call commit() before
  // unmounting so typed text is captured even when blur won't fire.
  useImperativeHandle(ref, () => ({
    commit: () => {
      commit({ requireQuery: true })
    },
  }), [filtered, highlight, query, newColor, exactMatch]) // eslint-disable-line react-hooks/exhaustive-deps

  const showCreate = Boolean(query.trim() && !exactMatch)

  const input = (
    <input
      ref={inputRef}
      value={query}
      onChange={(e) => { setQuery(e.target.value); setHighlight(0) }}
      onBlur={handleBlur}
      onKeyDown={(e) => {
        if (e.key === 'Enter') { e.preventDefault(); handleEnter() }
        else if (e.key === 'Escape') { e.preventDefault(); onClose?.() }
        else if (e.key === 'ArrowDown') { setHighlight((h) => Math.min(h + 1, filtered.length - 1)) }
        else if (e.key === 'ArrowUp')   { setHighlight((h) => Math.max(h - 1, 0)) }
      }}
      placeholder={isMenu ? 'Search or create a label' : placeholder}
      aria-label={isMenu ? 'Search or create a label' : undefined}
      autoFocus
      className={isMenu
        ? 'w-full h-7 pl-8 pr-2.5 text-body bg-transparent border-0 focus:outline-none text-[var(--text-primary)] placeholder:text-[var(--text-muted)]'
        : inputClassName}
    />
  )

  return (
    <div ref={wrapRef} className="relative" data-menu-root>
      {!isMenu && input}
      {/* Standard dropdown surface (PANEL_BASE in ui/Popover) — kept outside
          Popover because this combobox is "open while mounted" and its
          blur/commit wiring owns the close lifecycle. Portaled to body:
          mounted off-screen until first measure so the flip/clamp math
          always sees a real panel height. */}
      {createPortal(
      <div
        ref={panelRef}
        data-menu-root
        style={{ position: 'fixed', ...(coords || { top: -9999, left: -9999 }) }}
        className={`z-50 ${isMenu ? 'w-[224px]' : 'w-[220px]'} p-1.5 bg-[var(--surface-popover)] rounded-[14px] shadow-[var(--overlay-ring),var(--shadow-overlay)] animate-dropdown overflow-hidden`}>
        {isMenu && (
          <div className={`relative -mx-1.5 px-1.5 pb-1.5 ${filtered.length || showCreate ? 'mb-1' : ''} border-b border-[var(--border-subtle)]`}>
            <MagnifyingGlass size={16} data-icon-exempt="picker-muted" aria-hidden className="absolute left-4 top-1.5 text-[var(--text-muted)] pointer-events-none" />
            {input}
          </div>
        )}
        {filtered.length > 0 && (
          <div className="max-h-[224px] overflow-y-auto subtle-scrollbar">
            {filtered.map((l, i) => (
              <button
                key={l.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setHighlight(i)}
                onClick={() => { onPick(l); setQuery(''); setHighlight(0) }}
                className={`${ROW} ${i === highlight ? 'bg-[var(--fill-ghost-hover)]' : ''}`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${COLOR_DOT_CLASSES[l.color] || ''}`} />
                <span className="capitalize truncate">{l.text}</span>
              </button>
            ))}
          </div>
        )}
        {showCreate && (
          <>
            {filtered.length > 0 && <div role="separator" className={DIVIDER} />}
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { onCreate(query.trim(), newColor); setQuery(''); setHighlight(0) }}
              className={`${ROW} hover:bg-[var(--fill-ghost-hover)]`}
            >
              {isMenu
                ? <span className="w-4 h-4 flex items-center justify-center shrink-0"><Plus size={16} /></span>
                : <span className={`w-2 h-2 rounded-full shrink-0 ${COLOR_DOT_CLASSES[newColor]}`} />}
              <span className="truncate">Create “{query.trim()}”</span>
            </button>
            {!isMenu && (
              <div className="flex items-center justify-start gap-1.5 px-2.5 pb-1.5 pt-1.5">
                {LABEL_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => { e.stopPropagation(); setNewColor(c) }}
                    aria-label={`Use ${c}`}
                    className={`w-3 h-3 rounded-full ${COLOR_DOT_CLASSES[c]} ${
                      newColor === c
                        ? 'ring-1 ring-offset-1 ring-offset-[var(--surface-popover)] ring-[var(--ink)]'
                        : ''
                    }`}
                  />
                ))}
              </div>
            )}
          </>
        )}
        {(filtered.length > 0 || showCreate) && <div role="separator" className={DIVIDER} />}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onManage()}
          className={`${ROW} hover:bg-[var(--fill-ghost-hover)]`}
        >
          <span className="w-4 h-4 flex items-center justify-center shrink-0">
            <Tag size={16} />
          </span>
          <span className="truncate">Manage labels</span>
        </button>
      </div>,
      document.body,
      )}
    </div>
  )
})

export default LabelAutocomplete
