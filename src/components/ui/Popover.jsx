import { useEffect, useState, useRef, useCallback, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { OVERLAY_EXIT_MS, SHEET_EXIT_MS } from '../../constants/motion'
import { useIsTouchPhone } from '../../hooks/useMediaQuery'
import { cn } from '../../utils/cn'
import { PopoverLayers, SheetDrill } from './popoverLayers'
import { focusFirstRow, handleMenuKeyDown } from './menuKeys'

// Anchor-relative positioning for the default (inline) panel.
const PLACEMENT = {
  'bottom-start': 'top-full left-0 mt-1.5 origin-top-left',
  'bottom-end':   'top-full right-0 mt-1.5 origin-top-right',
  'top-start':    'bottom-full left-0 mb-1.5 origin-bottom-left',
  'top-end':      'bottom-full right-0 mb-1.5 origin-bottom-right',
}

// Transform-origin only — used when `portal` positions the panel via fixed
// coordinates instead of the anchor-relative PLACEMENT classes.
const ORIGIN = {
  'bottom-start': 'origin-top-left',
  'bottom-end':   'origin-top-right',
  'top-start':    'origin-bottom-left',
  'top-end':      'origin-bottom-right',
}

// claude.ai menu structure (2026-12-07): r14, p6, no border — an inset
// ring + a theme-aware shadow (DESIGN.md §4). Menu.Sub's panel shares it.
export const PANEL_SURFACE =
  'p-1.5 bg-[var(--surface-popover)] rounded-menu ' +
  'shadow-[var(--overlay-ring),var(--shadow-overlay)]'
const PANEL_VISUAL = `z-50 min-w-[200px] ${PANEL_SURFACE}`

export default function Popover({
  open,
  onOpenChange,
  placement = 'bottom-start',
  panel,
  panelClassName = '',
  closeOnEscape = true,
  closeOnOutsideClick = true,
  className = '',
  // The panel's ARIA role. Menu passes "menu"; a plain popover is a dialog.
  panelRole = 'dialog',
  // When true the panel renders in a body-level portal, positioned `fixed`
  // from the anchor's rect. Use inside a clipping/scrolling container (e.g. a
  // scrollable modal list) where an `absolute` panel would be cut off.
  portal = false,
  // 'instant' (default): the desktop panel appears and disappears with no
  // animation, as claude.ai's click-opened menus (animation audit,
  // 2026-12-14). 'dropdown': grows in and fades out on the overlay
  // durations — only the marketing nav's hover menu (claude.com's slide).
  // The phone bottom sheet keeps its slide either way.
  motion = 'instant',
  children,
}) {
  const [rendered, setRendered] = useState(open)
  const [exiting, setExiting] = useState(false)
  const anchorRef = useRef(null)
  const panelRef = useRef(null)
  const [coords, setCoords] = useState(null)
  const layersRef = useRef(null)
  if (!layersRef.current) layersRef.current = new Set()
  const isMenu = panelRole === 'menu'
  // Set when the trigger opens the panel from the keyboard (Enter, Space,
  // ↓): a menu then focuses its first row. A pointer open leaves focus on
  // the trigger, as before.
  const keyboardOpen = useRef(false)

  // The trigger: the anchor's first focusable element outside the panel.
  const focusTrigger = useCallback(() => {
    const candidates = anchorRef.current?.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    ) || []
    const trigger = Array.from(candidates).find((el) => !panelRef.current?.contains(el))
    trigger?.focus()
  }, [])
  // On a phone with a finger every popover becomes a bottom sheet
  // (claude.ai, 2026-12-07) — full width, grab handle, dimmed page.
  const sheet = useIsTouchPhone()
  // A Menu.Sub drilled into inside the sheet ({ id, node, back }), or null.
  // Kept through the exit animation; cleared once the panel unmounts.
  const [drill, setDrill] = useState(null)
  // Cleared during render (no frame of the stale list): when the menu
  // reopens, even inside its exit animation, and when it stops being a
  // sheet (a rotation or resize), so Escape and ← work as usual.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open && drill) setDrill(null)
  }
  if (!sheet && drill) setDrill(null)
  const drillCtx = useMemo(() => (sheet ? { drill, setDrill } : null), [sheet, drill])
  useEffect(() => {
    if (!rendered) setDrill(null)
  }, [rendered])

  useEffect(() => {
    if (open) {
      setRendered(true)
      setExiting(false)
      return
    }
    if (!rendered) return
    if (!sheet && motion === 'instant') {
      setRendered(false)
      return
    }
    setExiting(true)
    const t = setTimeout(() => {
      setRendered(false)
      setExiting(false)
    }, sheet ? SHEET_EXIT_MS : OVERLAY_EXIT_MS)
    return () => clearTimeout(t)
  }, [open, rendered, sheet, motion])

  // Outside-click close. A click counts as "inside" if it lands on the anchor
  // OR the panel — the panel may live in a body-level portal, so a single
  // wrapper.contains() wouldn't see it.
  useEffect(() => {
    if (!open || !closeOnOutsideClick) return
    const onDown = (e) => {
      if (anchorRef.current?.contains(e.target)) return
      if (panelRef.current?.contains(e.target)) return
      for (const node of layersRef.current) if (node.contains(e.target)) return
      onOpenChange?.(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open, closeOnOutsideClick, onOpenChange])

  useEffect(() => {
    if (!open || !closeOnEscape) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        // Drilled into a submenu in the sheet: Escape goes back one level.
        if (drill) {
          e.stopPropagation()
          e.preventDefault()
          drill.back()
          return
        }
        // An open Menu.Sub inside this panel takes this Escape (it closes
        // only itself and hands focus back to its row).
        if (panelRef.current?.querySelector('[data-submenu-open]')) return
        e.stopPropagation()
        if (isMenu && panelRef.current?.contains(document.activeElement)) {
          // Keyboard use inside a menu: focus goes back to its trigger.
          focusTrigger()
        } else if (document.activeElement instanceof HTMLElement) {
          // Blur whatever is focused (typically the trigger button) so the
          // keyboard-modality flip from Escape doesn't surface a
          // :focus-visible ring on the trigger after the popover closes.
          document.activeElement.blur()
        }
        onOpenChange?.(false)
      }
    }
    // Window capture runs before Modal's document-capture listener, so
    // stopPropagation here keeps Escape from also closing the dialog the
    // popover sits in (one Escape = close the innermost layer).
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open, closeOnEscape, onOpenChange, isMenu, focusTrigger, drill])

  // A keyboard-opened menu focuses its first row once the panel is in the
  // DOM (a portalled one waits for its coordinates) — unless something in
  // it already took focus (a search box's autoFocus).
  useEffect(() => {
    if (!open) {
      keyboardOpen.current = false
      return
    }
    if (!isMenu || !keyboardOpen.current || !rendered || (portal && !sheet && !coords)) return
    keyboardOpen.current = false
    if (!panelRef.current?.contains(document.activeElement)) focusFirstRow(panelRef.current)
  }, [open, isMenu, rendered, portal, sheet, coords])

  const onAnchorKeyDown = (e) => {
    if (!isMenu || panelRef.current?.contains(e.target)) return
    if (e.key === 'Enter' || e.key === ' ') {
      keyboardOpen.current = true
    } else if (e.key === 'ArrowDown' && !open) {
      e.preventDefault()
      keyboardOpen.current = true
      onOpenChange?.(true)
    }
  }

  // Inside a menu panel: ↑ ↓ Home End move between rows (menuKeys.js); Tab
  // leaves the menu, closing it and continuing from its trigger (APG): focus
  // moves to the trigger and the browser's own Tab then moves on from there.
  // That works because the closing panel is `inert` (below) — an inline panel
  // is the trigger's next DOM sibling, so without it Tab would land on a row
  // of the fading panel, which then unmounts and drops focus to <body>.
  const onPanelKeyDown = (e) => {
    if (drill && e.key === 'ArrowLeft') {
      e.preventDefault()
      e.stopPropagation()
      drill.back()
      return
    }
    if (handleMenuKeyDown(e, panelRef.current)) return
    if (e.key === 'Tab') {
      focusTrigger()
      onOpenChange?.(false)
    }
  }

  // Fixed-position the portaled panel from the anchor's rect, and keep it
  // pinned as ancestors scroll (e.g. a scrollable modal list) or the window
  // resizes.
  const updatePosition = useCallback(() => {
    const a = anchorRef.current
    if (!a) return
    const r = a.getBoundingClientRect()
    const gap = 6
    const next = {}
    // Vertical flip: honor the requested side unless the panel would run off
    // the viewport there AND the opposite side has more room (tall panels
    // like the calendar near the bottom of the screen).
    const panelH = panelRef.current?.offsetHeight || 0
    const spaceBelow = window.innerHeight - r.bottom - gap
    const spaceAbove = r.top - gap
    const wantBottom = placement.startsWith('bottom')
    const fitsPreferred = wantBottom ? panelH <= spaceBelow : panelH <= spaceAbove
    const preferredIsRoomier = wantBottom ? spaceBelow >= spaceAbove : spaceAbove >= spaceBelow
    const openBottom = wantBottom === (fitsPreferred || preferredIsRoomier)
    if (openBottom) next.top = Math.round(r.bottom + gap)
    else next.bottom = Math.round(window.innerHeight - r.top + gap)
    if (placement.endsWith('start')) next.left = Math.round(r.left)
    else next.right = Math.round(window.innerWidth - r.right)
    // Identity-stable when unchanged so the re-measure effect below can key
    // on coords without looping.
    setCoords((prev) =>
      prev && prev.top === next.top && prev.bottom === next.bottom &&
      prev.left === next.left && prev.right === next.right ? prev : next
    )
  }, [placement])

  // The portal panel mounts only once coords exist, so the first positioning
  // pass measures a null panel (height 0 → never flips). Re-run once the
  // panel is real; identity-stable coords stop this from looping.
  useEffect(() => {
    if (open && portal && rendered && coords) updatePosition()
  }, [open, portal, rendered, coords, updatePosition])

  useEffect(() => {
    // Wait for `rendered` (the panel mounts one commit after `open` flips) —
    // positioning earlier measures a null panel, so the flip-when-cut-off
    // check reads height 0 and never flips on first open.
    if (!open || !portal || !rendered) return
    updatePosition()
    const onMove = () => updatePosition()
    // Capture phase so inner scrollers (not just window) trigger a reposition.
    window.addEventListener('scroll', onMove, true)
    window.addEventListener('resize', onMove)
    return () => {
      window.removeEventListener('scroll', onMove, true)
      window.removeEventListener('resize', onMove)
    }
  }, [open, portal, rendered, updatePosition])

  const animClass = motion === 'dropdown' ? (exiting ? 'animate-dropdown-out pointer-events-none' : 'animate-dropdown') : ''
  // A closing panel is inert: keyed off `open` (not `exiting`) so it is set
  // in the same render the closing keydown triggers, before the browser runs
  // Tab's default action.
  const inert = !open || undefined

  const panelNode = (
    <div
      ref={panelRef}
      role={panelRole}
      inert={inert}
      onKeyDown={isMenu ? onPanelKeyDown : undefined}
      data-menu-root
      style={portal ? { position: 'fixed', ...coords } : undefined}
      className={
        portal
          ? cn(PANEL_VISUAL, animClass, ORIGIN[placement] || ORIGIN['bottom-start'], panelClassName)
          : cn('absolute', PANEL_VISUAL, animClass, PLACEMENT[placement] || PLACEMENT['bottom-start'], panelClassName)
      }
    >
      {panel}
    </div>
  )

  // Bottom sheet: portaled, so no ancestor can clip it. The scrim is
  // outside panelRef, so a tap on it closes through the outside-click
  // handler above; panelClassName (widths meant for an anchored panel) is
  // deliberately dropped.
  const sheetNode = (
    <>
      <div
        aria-hidden="true"
        className={cn('fixed inset-0 z-50 bg-[var(--overlay-backdrop)]', exiting ? 'animate-sheet-scrim-out' : 'animate-sheet-scrim-in')}
      />
      <div
        ref={panelRef}
        role={panelRole}
        inert={inert}
        onKeyDown={isMenu ? onPanelKeyDown : undefined}
        data-menu-root
        data-sheet
        className={cn(
          'fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto',
          'rounded-t-menu bg-[var(--surface-popover)] px-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]',
          'shadow-[var(--overlay-ring),var(--shadow-overlay)]',
          exiting ? 'animate-sheet-out pointer-events-none' : 'animate-sheet-in',
        )}
      >
        <div className="h-8 grid place-items-center" aria-hidden="true">
          <span className="w-9 h-1 rounded-full bg-[var(--border-default)]" />
        </div>
        {/* Hidden, not unmounted, while a submenu is drilled into: the Sub
            keeps its state and its row is there to take focus back. */}
        <div hidden={drill ? true : undefined}>{panel}</div>
        {drill?.node}
      </div>
    </>
  )

  return (
    <PopoverLayers.Provider value={layersRef.current}>
      <SheetDrill.Provider value={drillCtx}>
      <div
        ref={anchorRef}
        data-menu-root
        className={cn('relative', className)}
        onKeyDown={isMenu ? onAnchorKeyDown : undefined}
        onPointerDown={isMenu ? () => { keyboardOpen.current = false } : undefined}
      >
        {children}
        {sheet && rendered && createPortal(sheetNode, document.body)}
        {!sheet && !portal && rendered && panelNode}
        {!sheet && portal && rendered && coords && createPortal(panelNode, document.body)}
      </div>
      </SheetDrill.Provider>
    </PopoverLayers.Provider>
  )
}
