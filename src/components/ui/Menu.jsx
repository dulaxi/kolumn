import { createContext, forwardRef, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Check, CaretRight } from '@phosphor-icons/react'
import Popover, { PANEL_SURFACE } from './Popover'
import { SUBMENU_HOVER_MS } from '../../constants/motion'

function mergeClassNames(...parts) {
  return parts.filter(Boolean).join(' ')
}

// True inside a Menu.Sub panel (role="menu"), whose rows are menuitems.
// Top-level rows stay plain buttons (unchanged; see Task 6b report).
const InSubmenu = createContext(false)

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
  selected = false,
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
  const inSubmenu = useContext(InSubmenu)
  // Multi-select checkbox replaces the leading icon slot
  const leadingIcon = checkbox ? (
    <span
      className={mergeClassNames(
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
      role={inSubmenu ? 'menuitem' : undefined}
      data-menu-item
      data-has-description={description ? '' : undefined}
      onClick={onSelect}
      className={mergeClassNames(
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
          className={mergeClassNames(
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

const SUB_ITEMS = '[data-menu-item]:not(:disabled)'

/**
 * Menu.Sub — a row that opens a nested menu ("Move to › column"). Opens on
 * hover after SUBMENU_HOVER_MS, on click (never closes it), or on → (focusing its first
 * item); ← or Escape closes only the submenu and returns focus to the row.
 * ↑ ↓ move inside it. It opens to the right and flips left when the
 * viewport has no room. Positioned inside the parent panel, so the parent
 * must not scroll (a Select-style `overflow-y-auto` list would clip it).
 */
function MenuSub({ label, icon, disabled = false, className = '', children }) {
  const [open, setOpen] = useState(false)
  const [flip, setFlip] = useState(false)
  const wrapRef = useRef(null)
  const rowRef = useRef(null)
  const panelRef = useRef(null)
  const timer = useRef(null)
  const focusFirst = useRef(false)

  useEffect(() => () => clearTimeout(timer.current), [])

  const items = () => Array.from(panelRef.current?.querySelectorAll(SUB_ITEMS) || [])
    // Only this submenu's own rows, not a nested submenu's.
    .filter((el) => el.closest('[data-submenu-panel]') === panelRef.current)

  const panelId = useId()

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

  // Side: right of the row unless the panel would leave the viewport there.
  useLayoutEffect(() => {
    if (!open) return
    const row = wrapRef.current?.getBoundingClientRect()
    const width = panelRef.current?.offsetWidth || 200
    if (row) setFlip(row.right + width + 6 > window.innerWidth)
    if (focusFirst.current) {
      focusFirst.current = false
      items()[0]?.focus()
    }
  }, [open])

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

  const onPanelKeyDown = (e) => {
    const list = items()
    const i = list.indexOf(document.activeElement)
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      e.stopPropagation()
      closeToRow()
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      e.stopPropagation()
      const step = e.key === 'ArrowDown' ? 1 : -1
      list[(i + step + list.length) % list.length]?.focus()
    }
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
        className={mergeClassNames(open ? 'bg-[var(--fill-ghost-hover)]' : '', className)}
      >
        {label}
      </MenuItem>
      {open && !disabled && (
        <div
          ref={panelRef}
          id={panelId}
          role="menu"
          data-submenu-panel
          onKeyDown={onPanelKeyDown}
          className={mergeClassNames(
            'absolute -top-1.5 z-50 min-w-[200px] animate-dropdown',
            PANEL_SURFACE,
            flip ? 'right-full mr-1.5 origin-top-right' : 'left-full ml-1.5 origin-top-left',
          )}
        >
          <InSubmenu.Provider value>{children}</InSubmenu.Provider>
        </div>
      )}
    </div>
  )
}

function MenuDivider({ className = '' }) {
  // claude.ai's separator, 10% ink (pick 20; was --border-subtle's 8%).
  return <div className={mergeClassNames('h-px bg-[var(--border-divider)] my-1 mx-2.5', className)} />
}

function MenuLabel({ children, className = '' }) {
  return (
    <div className={mergeClassNames('px-2.5 pt-1.5 pb-1 text-caption font-[520] text-[var(--text-muted)]', className)}>
      {children}
    </div>
  )
}

function Menu(props) {
  return <Popover {...props} />
}

Menu.Item = MenuItem
Menu.Divider = MenuDivider
Menu.Label = MenuLabel
Menu.Sub = MenuSub

export default Menu
