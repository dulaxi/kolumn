import { forwardRef, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, CaretLeft, CaretRight } from '@phosphor-icons/react'
import Popover, { PANEL_SURFACE } from './Popover'
import { PopoverLayers, SheetDrill } from './popoverLayers'
import { focusFirstRow, handleMenuKeyDown } from './menuKeys'
import { SUBMENU_HOVER_MS } from '../../constants/motion'
import { cn } from '../../utils/cn'

const MenuItem = forwardRef(function MenuItem({
  icon,
  shortcut,
  // `value` shows the row's current setting on the right; `chevron` marks the
  // row as opening a further list. Together they make the settings-row shape —
  // "Sort by ......... Name ›" — as opposed to the checklist shape, where each
  // row IS an option and `selected` ticks the chosen one. A menu should pick
  // one shape: rows that lead somewhere, or rows that choose something.
  value,
  chevron = false,
  destructive = false,
  // Any `selected` on a non-checkbox row (even false, or a falsy `a && b`)
  // makes it one choice of a single-select list (menuitemradio); leave it
  // out on plain action rows.
  selected,
  checkbox = false,
  // Second line under the label (claude.ai's model picker, 2026-12-10):
  // 12px secondary; the row grows to two lines. Opt-in — one-line rows are
  // untouched.
  description,
  onSelect,
  className = '',
  children,
  ...rest
}, ref) {
  // Rows are menuitems (the panel is role="menu"): a checkbox row is a
  // menuitemcheckbox, a row given `selected` at all a menuitemradio. A
  // caller's own `role` (Select's "option") wins.
  const role = rest.role ?? (checkbox ? 'menuitemcheckbox' : selected !== undefined ? 'menuitemradio' : 'menuitem')
  const checkable = role === 'menuitemcheckbox' || role === 'menuitemradio'
  // Multi-select checkbox replaces the leading icon slot
  const leadingIcon = checkbox ? (
    <span
      className={cn(
        'w-3.5 h-3.5 rounded-md border flex items-center justify-center shrink-0',
        selected
          ? 'bg-[var(--ink)] border-[var(--ink)]'
          : 'border-[var(--border-default)]',
      )}
    >
      {selected && <Check data-icon-exempt="tick" className="w-2.5 h-2.5 text-[var(--surface-card)]" />}
    </span>
  ) : icon

  return (
    <button
      ref={ref}
      type="button"
      role={role}
      aria-checked={checkable ? Boolean(selected) : undefined}
      data-menu-item
      data-has-description={description ? '' : undefined}
      onClick={onSelect}
      className={cn(
        // claude.ai menu row (2026-12-07): h-control / text-body w450 / rounded-lg /
        // px-2.5, hover on --fill-ghost-hover. A described row is claude.ai's
        // 46px two-line item: 4px top, 6px bottom (claude.ai's p 4/10/5; 5px is no step).
        'w-full flex items-center gap-2 px-2.5 text-body font-[450] rounded-lg',
        description ? 'min-h-control pt-1 pb-1.5' : 'h-control',
        'select-none transition-colors duration-[var(--dur-hover)] ease-hover text-left cursor-pointer',
        'focus:outline-none focus-visible:bg-[var(--fill-ghost-hover)]',
        destructive
          ? 'text-[var(--label-red-text)] hover:bg-[var(--label-red-bg)]'
          : 'text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)]',
        'disabled:opacity-40 disabled:pointer-events-none',
        className,
      )}
      {...rest}
    >
      {/* The icon matches its label's colour rather than sitting a shade
          behind it. It was --color-stone, which read as muted next to ink text
          and made every menu item look half-disabled. The trailing `shortcut`
          below keeps stone deliberately: a keyboard hint IS secondary to the
          action, whereas the icon is just the action again, in glyph form.
          20px, claude.ai's menu icon (owner pick 2026-12-10, DESIGN.md §5):
          the slot sizes any glyph it is handed, so a caller can't drift. */}
      {leadingIcon && (
        <span
          data-menu-icon
          className={cn(
            'shrink-0 flex items-center justify-center [&>svg]:size-5',
            destructive ? 'text-[var(--label-red-text)]' : 'text-[var(--text-primary)]',
          )}
          style={{ width: 20, height: 20 }}
        >
          {leadingIcon}
        </span>
      )}
      {description ? (
        <span className="flex-1 min-w-0 flex flex-col">
          <span className="truncate">{children}</span>
          <span className="truncate text-footnote font-normal text-[var(--text-secondary)]">{description}</span>
        </span>
      ) : (
        <span className="flex-1 truncate">{children}</span>
      )}
      {value && (
        <span className="shrink-0 text-[var(--text-muted)] truncate max-w-[9rem]">{value}</span>
      )}
      {chevron && <CaretRight className="w-4 h-4 shrink-0 text-[var(--text-secondary)]" />}
      {/* Single-select checkmark trails the label. Accent blue (pick 21,
          2026-12-10): lime means success, and a choice is not one; blue
          matches the checked Checkbox. */}
      {selected && !checkbox && (
        <Check className="w-4 h-4 text-[var(--fill-accent)] shrink-0" />
      )}
      {shortcut && (
        <span className="ml-auto text-caption text-[var(--text-muted)] shrink-0">
          {shortcut}
        </span>
      )}
    </button>
  )
})

// The submenu's offset from its row: 6px past the parent panel's edge
// (the row sits 6px inside it) and 6px above, so the first row lines up.
const SUB_GAP = 6

/**
 * Menu.Sub — a row that opens a nested menu ("Move to › column"). Opens on
 * hover after SUBMENU_HOVER_MS, on click (never closes it), or on → (focusing its first
 * item); ← or Escape closes only the submenu and returns focus to the row.
 * ↑ ↓ move inside it. It opens to the right and flips left when the
 * viewport has no room, and shifts up when it would run off the bottom. The panel renders in a body-level portal, fixed to
 * the row's rect, so a scrolling parent list cannot clip it; it counts as
 * inside its Popover for outside clicks (PopoverLayers), and React's
 * enter/leave events follow the component tree, so hover-intent spans the
 * row and the portalled panel.
 *
 * In a phone bottom sheet there is no side panel: tapping the row (or →)
 * drills in — the sheet shows a "‹ label" back row and the Sub's items in
 * place of its own list (DESIGN.md §4). The back row, ← or Escape go back
 * and refocus the row.
 */
function MenuSub({ label, icon, disabled = false, className = '', children }) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState(null)
  const wrapRef = useRef(null)
  const rowRef = useRef(null)
  const panelRef = useRef(null)
  const timer = useRef(null)
  const focusFirst = useRef(false)
  const layers = useContext(PopoverLayers)
  const drillCtx = useContext(SheetDrill)

  useEffect(() => () => clearTimeout(timer.current), [])

  const panelId = useId()

  // Sheet mode (drillCtx set): this Sub is drilled into when the sheet's
  // drill carries its id.
  const drilledHere = drillCtx?.drill?.id === panelId
  const focusOnDrill = useRef(null) // 'back' | 'row' | null
  const setDrill = drillCtx?.setDrill
  const goBack = useCallback(() => {
    focusOnDrill.current = 'row'
    setDrill?.((d) => (d?.id === panelId ? null : d))
  }, [setDrill, panelId])
  // The back row renders after this Sub in the sheet, so its ref attaches
  // after this Sub's layout effects: it takes focus from its own ref.
  const backRef = useCallback((el) => {
    if (el && focusOnDrill.current === 'back') {
      focusOnDrill.current = null
      el.focus()
    }
  }, [])
  const drillNode = useCallback((items) => (
    <div key={panelId} data-sheet-drill>
      <MenuItem ref={backRef} icon={<CaretLeft />} onSelect={goBack}>
        <span className="sr-only">Back: </span>{label}
      </MenuItem>
      {items}
    </div>
  ), [panelId, goBack, backRef, label])
  const drillIn = () => {
    if (disabled) return
    focusOnDrill.current = 'back'
    setDrill({ id: panelId, node: drillNode(children), back: goBack })
  }
  // Keep the drilled list live: new items (or label) replace the node.
  useLayoutEffect(() => {
    if (!drilledHere) return
    setDrill((d) => (d?.id === panelId ? { ...d, node: drillNode(children) } : d))
  }, [drilledHere, children, drillNode, setDrill, panelId])
  // Coming back out, focus returns to this Sub's row (unhidden by now).
  useLayoutEffect(() => {
    if (drilledHere || focusOnDrill.current !== 'row') return
    focusOnDrill.current = null
    rowRef.current?.focus()
  }, [drilledHere])

  const later = (next) => {
    clearTimeout(timer.current)
    // A disabled row never opens; leaving may still close a stale panel.
    if (disabled && next) return
    timer.current = setTimeout(() => setOpen(next), SUBMENU_HOVER_MS)
  }
  const openNow = (withFocus) => {
    if (disabled) return
    clearTimeout(timer.current)
    focusFirst.current = withFocus
    setOpen(true)
  }
  const closeToRow = () => {
    clearTimeout(timer.current)
    setOpen(false)
    rowRef.current?.focus()
  }

  // Fixed coordinates from the row's rect: right of the row unless the
  // panel would leave the viewport there, then left of it.
  const place = useCallback(() => {
    const row = wrapRef.current?.getBoundingClientRect()
    if (!row) return
    const width = panelRef.current?.offsetWidth || 200
    const flip = row.right + width + SUB_GAP > window.innerWidth
    // Aligned to the row when it fits; near the bottom, shifted up so the
    // panel's last row stays inside the viewport.
    const height = panelRef.current?.offsetHeight || 0
    const top = Math.max(SUB_GAP, Math.min(row.top - SUB_GAP, window.innerHeight - height - SUB_GAP))
    const next = flip
      ? { top, right: document.documentElement.clientWidth - row.left + SUB_GAP, flip }
      : { top, left: row.right + SUB_GAP, flip }
    setPos((prev) =>
      prev && prev.top === next.top && prev.left === next.left && prev.right === next.right ? prev : next
    )
  }, [])

  useLayoutEffect(() => {
    if (!open) return
    place()
    if (focusFirst.current) {
      focusFirst.current = false
      focusFirstRow(panelRef.current)
    }
  }, [open, place])

  // Keep it pinned to the row while anything scrolls or the window resizes.
  useEffect(() => {
    if (!open) return
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [open, place])

  // The portalled panel is part of the parent Popover for outside clicks.
  const setPanel = useCallback((node) => {
    if (panelRef.current) layers?.delete(panelRef.current)
    panelRef.current = node
    if (node) layers?.add(node)
  }, [layers])

  // Escape closes the innermost open submenu only. Registered on window
  // capture like Popover's (which steps aside while a submenu is open), so
  // it runs before Modal's and stops there.
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      if (panelRef.current?.querySelector('[data-submenu-open]')) return
      e.stopPropagation()
      e.preventDefault()
      closeToRow()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open])

  const onRowKeyDown = (e) => {
    if (disabled) return
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      openNow(true)
    }
  }

  // ← closes back to the row; ↑ ↓ Home End are the shared menu keys.
  const onPanelKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      e.stopPropagation()
      closeToRow()
    } else {
      handleMenuKeyDown(e, panelRef.current)
    }
  }

  if (drillCtx) {
    return (
      <MenuItem
        ref={rowRef}
        icon={icon}
        chevron
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={drilledHere}
        onSelect={drillIn}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowRight') return
          e.preventDefault()
          drillIn()
        }}
        className={className}
      >
        {label}
      </MenuItem>
    )
  }

  return (
    <div
      ref={wrapRef}
      className="relative"
      data-submenu-open={open ? '' : undefined}
      onMouseEnter={() => later(true)}
      onMouseLeave={() => later(false)}
    >
      <MenuItem
        ref={rowRef}
        icon={icon}
        chevron
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        // Click only opens: a hover may already have opened it, and a toggle
        // would shut it under the pointer.
        onSelect={() => openNow(false)}
        onKeyDown={onRowKeyDown}
        className={cn(open ? 'bg-[var(--fill-ghost-hover)]' : '', className)}
      >
        {label}
      </MenuItem>
      {open && !disabled && createPortal(
        <div
          ref={setPanel}
          id={panelId}
          role="menu"
          data-submenu-panel
          data-menu-root
          data-side={pos?.flip ? 'left' : 'right'}
          onKeyDown={onPanelKeyDown}
          // Hidden for the one layout pass before the row is measured.
          style={{ position: 'fixed', top: pos?.top, left: pos?.left, right: pos?.right, visibility: pos ? undefined : 'hidden', maxHeight: `calc(100vh - ${SUB_GAP * 2}px)`, overflowY: 'auto' }}
          className={cn(
            'z-50 min-w-[200px] animate-dropdown',
            PANEL_SURFACE,
            pos?.flip ? 'origin-top-right' : 'origin-top-left',
          )}
        >
          {children}
        </div>,
        document.body,
      )}
    </div>
  )
}

function MenuDivider({ className = '' }) {
  // claude.ai's separator, 10% ink (pick 20; was --border-subtle's 8%).
  return <div role="separator" className={cn('h-px bg-[var(--border-divider)] my-1 mx-2.5', className)} />
}

function MenuLabel({ children, className = '' }) {
  return (
    <div className={cn('px-2.5 pt-1.5 pb-1 text-caption font-[520] text-[var(--text-muted)]', className)}>
      {children}
    </div>
  )
}

// The panel is role="menu" and its rows menuitems. A caller whose panel is
// not a list of actions (a list of names, Select's listbox) passes
// panelRole="dialog".
function Menu({ panelRole = 'menu', ...props }) {
  return <Popover panelRole={panelRole} {...props} />
}

Menu.Item = MenuItem
Menu.Divider = MenuDivider
Menu.Label = MenuLabel
Menu.Sub = MenuSub

export default Menu
