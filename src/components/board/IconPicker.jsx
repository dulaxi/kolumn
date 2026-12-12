import { useState, useRef, useMemo, useEffect, useLayoutEffect } from 'react'
import { MagnifyingGlass, Prohibit, X } from '@phosphor-icons/react'
import { useIsTouchPhone } from '../../hooks/useMediaQuery'
import DynamicIcon from './DynamicIcon'
import {
  PHOSPHOR_CATEGORIES,
  searchPhosphor,
} from '../../data/phosphorIcons'
import Input from '../ui/Input'
import Modal from '../ui/Modal'
import Tooltip from '../ui/Tooltip'

// claude.ai's project icon picker (measured 2026-12-08): a 288px popover
// under its button — 12px radius, 12px padding, a 28px filled search, an
// 8-column grid of 29.5px cells (8px radius, 4px apart, 16px glyphs) in a
// fixed 288px scroller, a hairline, then a full-width 28px reset row.
// Kolumn keeps its category tabs (owner's call) as a row of 28px tabs
// between the grid and the reset row. Every part has a fixed height, so
// switching category or searching never moves anything (the old phone
// sheet shrank to fit short categories — Weather jumped it 300px).

const CATEGORY_TAB_GLYPH = {
  popular: 'star',
  arrows: 'arrows-out-cardinal',
  system: 'gear',
  communications: 'chat-circle',
  office: 'briefcase',
  editor: 'pencil-simple',
  design: 'palette',
  media: 'play-circle',
  people: 'users',
  objects: 'package',
  commerce: 'shopping-cart',
  finances: 'currency-dollar',
  'maps & travel': 'map-pin',
  nature: 'leaf',
  weather: 'cloud-sun',
  'health & wellness': 'heart',
  'technology & development': 'code',
  games: 'game-controller',
  brands: 'shapes',
}

// Recents: purely UI state, so localStorage rather than a store.
const RECENTS_KEY = 'kolumn:icon-picker:recents'
const RECENTS_LIMIT = 24

function loadRecents() {
  try {
    const raw = localStorage.getItem(RECENTS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}
function pushRecent(name) {
  if (!name) return
  try {
    const next = [name, ...loadRecents().filter((n) => n !== name)].slice(0, RECENTS_LIMIT)
    localStorage.setItem(RECENTS_KEY, JSON.stringify(next))
  } catch { /* localStorage unavailable — non-fatal */ }
}

// "arrow-circle-up" → "Arrow circle up", for the hover label.
function iconLabel(name) {
  const s = name.replace(/-/g, ' ')
  return s.charAt(0).toUpperCase() + s.slice(1)
}

const PANEL_W = 288
const GAP = 6
const EDGE = 8

// Pin the panel under its anchor (above it when there's no room below),
// clamped to the viewport. Null until measured: the first paint is transparent
// (opacity, not visibility — a visibility:hidden field can't take focus).
function useAnchoredPosition(anchorRef, panelRef, enabled) {
  const [pos, setPos] = useState(null)
  useLayoutEffect(() => {
    if (!enabled) return
    const place = () => {
      const a = anchorRef?.current
      const p = panelRef.current
      if (!a || !p) return
      const r = a.getBoundingClientRect()
      const h = p.offsetHeight
      const below = window.innerHeight - r.bottom - GAP - EDGE
      const above = r.top - GAP - EDGE
      const top = h <= below || below >= above ? r.bottom + GAP : r.top - GAP - h
      const left = Math.min(Math.max(EDGE, r.left), window.innerWidth - PANEL_W - EDGE)
      // Fits on neither side: slide up until the bottom edge is on screen.
      const clamped = Math.min(top, window.innerHeight - h - EDGE)
      setPos({ top: Math.max(EDGE, Math.round(clamped)), left: Math.round(left) })
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [enabled, anchorRef, panelRef])
  return pos
}

function IconGrid({ icons: iconList, value, onPick, onHover }) {
  return (
    <div className="grid grid-cols-8 gap-1">
      {iconList.map((name) => {
        const selected = value === name
        return (
          <button data-icon-exempt="picker-muted"
            key={name}
            type="button"
            onClick={() => onPick(name)}
            aria-label={iconLabel(name)}
            aria-pressed={selected}
            onMouseEnter={(e) => onHover(name, e.currentTarget)}
            onMouseLeave={() => onHover(null)}
            onFocus={(e) => onHover(name, e.currentTarget)}
            onBlur={() => onHover(null)}
            className={`aspect-square flex items-center justify-center rounded-lg cursor-pointer outline-none transition-colors duration-[var(--dur-hover)] ease-hover focus-visible:shadow-[var(--focus-halo)] ${
              selected
                ? 'bg-[var(--color-mauve-wash)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] hover:bg-[var(--fill-secondary)] hover:text-[var(--text-primary)] active:bg-[var(--fill-secondary-hover)]'
            }`}
          >
            <DynamicIcon name={name} className="w-4 h-4" />
          </button>
        )
      })}
    </div>
  )
}

export default function IconPicker({ value, onChange, onClose, anchorRef }) {
  const sheet = useIsTouchPhone()
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('popular')
  const [recents, setRecents] = useState(() => loadRecents())
  const [hover, setHover] = useState(null)
  const inputRef = useRef(null)
  const panelRef = useRef(null)
  const gridScrollRef = useRef(null)
  const tabsRef = useRef(null)
  const hoverTimer = useRef(null)

  const anchored = !sheet && !!anchorRef?.current
  const pos = useAnchoredPosition(anchorRef, panelRef, anchored)

  // Start every new list at the top.
  useEffect(() => {
    if (gridScrollRef.current) gridScrollRef.current.scrollTop = 0
    setHover(null)
  }, [activeCategory, search])

  useEffect(() => () => clearTimeout(hoverTimer.current), [])

  // Hover label after the Tooltip delay; one shared label, not one per cell.
  const handleHover = (name, el) => {
    clearTimeout(hoverTimer.current)
    if (!name) { setHover(null); return }
    hoverTimer.current = setTimeout(() => {
      const r = el.getBoundingClientRect()
      setHover({ name, x: r.left + r.width / 2, y: r.top })
    }, 300)
  }

  const handlePick = (name) => {
    pushRecent(name)
    setRecents(loadRecents())
    onChange(name)
    onClose()
  }

  const searchResults = useMemo(() => {
    return search.trim() ? searchPhosphor(search) : null
  }, [search])

  const tabs = useMemo(() => {
    const list = []
    if (recents.length) list.push({ key: 'recent', label: 'Recent', icons: recents, glyph: 'clock-counter-clockwise' })
    for (const cat of PHOSPHOR_CATEGORIES) {
      list.push({ ...cat, glyph: CATEGORY_TAB_GLYPH[cat.key] || 'circle' })
    }
    return list
  }, [recents])

  const currentTab = tabs.find((t) => t.key === activeCategory) || tabs[0]
  const displayIcons = currentTab?.icons || []

  // The tab row scrolls sideways with no scrollbar (a bar appearing would
  // change the panel's height); turn a mouse wheel's vertical scroll into
  // horizontal there.
  useEffect(() => {
    const el = tabsRef.current
    if (!el) return
    const onWheel = (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
      e.preventDefault()
      el.scrollLeft += e.deltaY
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  const pickTab = (key) => {
    setActiveCategory(key)
    setSearch('')
    inputRef.current?.focus()
  }

  const panelClass = sheet
    // Phone: Popover's bottom sheet, but a fixed height so it never resizes.
    ? 'fixed inset-x-0 bottom-0 h-[min(560px,85dvh)] rounded-t-menu px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] animate-sheet-in'
    : `w-[288px] rounded-xl p-3 animate-dropdown ${anchored ? 'fixed' : ''}`

  return (
    <Modal
      open
      onClose={onClose}
      animated={false}
      initialFocusRef={inputRef}
      ariaLabel="Choose an icon"
      zIndex={60}
      backdropClassName={sheet ? 'bg-[var(--overlay-backdrop)]' : 'bg-transparent'}
      contentClassName={anchored ? '' : sheet ? '' : 'flex items-center justify-center'}
    >
      <div
        ref={panelRef}
        data-icon-picker
        style={anchored ? { top: pos?.top ?? 0, left: pos?.left ?? 0, opacity: pos ? 1 : 0 } : undefined}
        className={`flex flex-col bg-[var(--surface-popover)] shadow-[var(--overlay-ring),var(--shadow-overlay)] ${panelClass}`}
      >
        {sheet && (
          <div className="h-8 -mb-1 grid place-items-center shrink-0" aria-hidden="true">
            <span className="w-9 h-1 rounded-full bg-[var(--border-default)]" />
          </div>
        )}

        {/* Search — the filled settings field; focus draws the blue border + halo. */}
        <div className="relative shrink-0">
          <MagnifyingGlass size={16} data-icon-exempt="picker-muted" className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
          <Input
            ref={inputRef}
            variant="filled"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search icons"
            aria-label="Search icons"
            className={`!pl-8 ${search ? '!pr-8' : ''} placeholder:!text-[var(--text-muted)]`}
          />
          {search && (
            <button
              type="button"
              onClick={() => { setSearch(''); inputRef.current?.focus() }}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 -translate-y-1/2 size-6 rounded-md inline-flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)]"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Grid — fixed height on desktop, fills the sheet on a phone. */}
        <div
          ref={gridScrollRef}
          className={`mt-2 overflow-y-auto subtle-scrollbar -mr-1 pr-1 ${sheet ? 'flex-1 min-h-0' : 'h-[288px] shrink-0'}`}
        >
          {searchResults && searchResults.length === 0 ? (
            <p className="py-12 text-center text-body text-[var(--text-muted)]">
              No icons match &ldquo;{search}&rdquo;
            </p>
          ) : (
            <IconGrid icons={searchResults || displayIcons} value={value} onPick={handlePick} onHover={handleHover} />
          )}
        </div>

        {/* Category tabs — always shown, so searching never changes the height. */}
        <div className={`-mx-3 mt-2 border-t border-[var(--border-subtle)] shrink-0 ${value ? '' : '-mb-1.5'}`}>
          <div ref={tabsRef} role="tablist" aria-label="Icon categories" className="flex gap-0.5 px-2 py-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {tabs.map((tab) => {
              const active = !searchResults && activeCategory === tab.key
              return (
                <Tooltip key={tab.key} content={tab.label}>
                  <button data-icon-exempt="picker-muted"
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={tab.label}
                    onClick={() => pickTab(tab.key)}
                    className={`shrink-0 size-7 inline-flex items-center justify-center rounded-lg cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--color-mauve-cream)] text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)] hover:bg-[var(--fill-ghost-hover)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <DynamicIcon name={tab.glyph} className="w-4 h-4" />
                  </button>
                </Tooltip>
              )
            })}
          </div>
        </div>

        {/* Remove — claude.ai's full-width reset row, under a hairline. */}
        {value && (
          <div className="-mx-3 border-t border-[var(--border-subtle)] px-1.5 pt-1.5 -mb-1.5 shrink-0">
            <button
              type="button"
              onClick={() => { onChange(null); onClose() }}
              className="w-full h-7 px-2 rounded-lg inline-flex items-center justify-center gap-2 text-body font-[450] text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)] transition-colors cursor-pointer"
            >
              <Prohibit size={16} />
              Remove icon
            </button>
          </div>
        )}
      </div>

      {hover && (
        <span
          role="tooltip"
          className="fixed z-[70] pointer-events-none -translate-x-1/2 -translate-y-full px-2 py-1 text-micro font-medium text-[var(--tooltip-fg)] bg-[var(--tooltip-bg)] rounded-md whitespace-nowrap animate-dropdown"
          style={{ left: hover.x, top: hover.y - 6 }}
        >
          {iconLabel(hover.name)}
        </span>
      )}
    </Modal>
  )
}
