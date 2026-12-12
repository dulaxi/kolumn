// The ARIA menu keyboard pattern, shared by a top-level role="menu" panel
// (Popover with panelRole="menu") and Menu.Sub's panel.
//
// ↓ / ↑ move between the panel's own rows and wrap; Home / End jump to the
// first / last. Disabled rows are skipped. A row that is not a <button>
// (AssigneePicker's div rows) is activated with Enter / Space. Inside a text
// field (a menu's search box) Home / End keep moving the caret, and ↓ / ↑
// step into the rows.

const ROWS = '[role="menuitem"],[role="menuitemradio"],[role="menuitemcheckbox"]'

// The rows that belong to `panel` itself — a nested submenu's rows live in
// their own role="menu" (and in a portal), so they are not counted, nor are
// rows hidden under a sheet's drilled-in submenu.
export function menuRows(panel) {
  if (!panel) return []
  return Array.from(panel.querySelectorAll(ROWS)).filter(
    (el) => el.closest('[role="menu"]') === panel && !el.closest('[hidden]') &&
      !el.disabled && el.getAttribute('aria-disabled') !== 'true',
  )
}

export function focusFirstRow(panel) {
  menuRows(panel)[0]?.focus()
}

const isTextField = (el) =>
  !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)

// Handles the key if it is a menu navigation key; returns true when it did
// (the event is then prevented and stopped, so an outer menu ignores it).
export function handleMenuKeyDown(e, panel) {
  const rows = menuRows(panel)
  if (!rows.length) return false
  const active = document.activeElement
  const i = rows.indexOf(active)
  const last = rows.length - 1
  let next = null
  switch (e.key) {
    case 'ArrowDown':
      next = rows[i < 0 ? 0 : (i + 1) % rows.length]
      break
    case 'ArrowUp':
      next = rows[i < 0 ? last : (i - 1 + rows.length) % rows.length]
      break
    case 'Home':
      if (isTextField(active)) return false
      next = rows[0]
      break
    case 'End':
      if (isTextField(active)) return false
      next = rows[last]
      break
    case 'Enter':
    case ' ':
      if (i < 0 || rows[i].tagName === 'BUTTON') return false
      e.preventDefault()
      e.stopPropagation()
      rows[i].click()
      return true
    default:
      return false
  }
  e.preventDefault()
  e.stopPropagation()
  next.focus()
  return true
}
