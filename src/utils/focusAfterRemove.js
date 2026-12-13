// Inline deletes unmount the focused control, and focus drops to <body>:
// a keyboard user starts over from the top of the page (audit A22).
//
// Mark each removable row `data-row` and its remove button
// `data-row-remove`. Call focusAfterRemove(button) from the delete handler,
// before the row goes: if the row holds focus, focus moves to the same
// control on the next row, else on the previous row, else to `fallback`
// (an element, or a function returning one).
//
// Nothing changes for a mouse user: a pointer delete only moves focus when
// the click focused the button (Chrome does, Safari doesn't), programmatic
// focus after a pointer press draws no ring, and fallbacks are never text
// fields (no caret appears).
//
// Rows that remount after the delete (a list keyed by index) are handled:
// focus is re-found by position once React has re-rendered.
//
// nextFocusTarget() is the same pick without the focus() — for a delete
// behind a confirm dialog, which picks on the click and focuses on confirm.

const ROW = '[data-row]'
const REMOVE = '[data-row-remove]'

function siblingRow(row, dir) {
  let node = row[dir]
  while (node && !node.matches?.(ROW)) node = node[dir]
  return node
}

export function nextFocusTarget(control, { match = REMOVE, fallback } = {}) {
  const row = control?.closest?.(ROW)
  if (!row || !row.contains(document.activeElement)) return null
  return siblingRow(row, 'nextElementSibling')?.querySelector(match)
    || siblingRow(row, 'previousElementSibling')?.querySelector(match)
    || (typeof fallback === 'function' ? fallback() : fallback)
    || null
}

export function focusAfterRemove(control, { match = REMOVE, fallback } = {}) {
  const row = control?.closest?.(ROW)
  const target = nextFocusTarget(control, { match, fallback })
  if (!target) return
  target.focus?.()
  // A list keyed by index (checklist items without ids) remounts the rows
  // after the removed one, taking the new focus with it. Once React has
  // re-rendered, if focus fell to <body>, find the row now at the same
  // place and focus its control there.
  const list = row.parentElement
  const rowsBefore = [...list.children].filter((el) => el.matches(ROW))
  const at = rowsBefore.indexOf(row)
  const wentPrevious = target === siblingRow(row, 'previousElementSibling')?.querySelector(match)
  requestAnimationFrame(() => {
    const active = document.activeElement
    if (active && active !== document.body) return
    const rowsNow = list.isConnected ? [...list.children].filter((el) => el.matches(ROW)) : []
    const again = rowsNow[wentPrevious ? at - 1 : at]?.querySelector(match)
      || (typeof fallback === 'function' ? fallback() : fallback)
    again?.focus?.()
  })
}
