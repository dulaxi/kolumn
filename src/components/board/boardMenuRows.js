// Which rows the board's ⋮ menu offers, and to whom.
//
// Extracted from BoardSelector so the permission split can be tested against
// the real rule rather than a copy of it. That split is the whole risk of this
// menu's existence: Activity, label management, archived cards and ghost mode
// used to be toolbar buttons every member could reach, and they moved into a
// menu that was previously owner-only. Get the gate wrong and four controls
// silently disappear for everyone who does not own the board.
//
// The ordering rule is the one every other menu in the app uses: rows grouped
// by what they act on, dividers by consequence, destructive last. The first
// group reads or configures the board's contents; the second changes the
// board's own identity; the third cannot be undone.
//
// Rows are descriptors, not elements — the icon and the handler for each key
// live in BoardSelector, which is the only place that has them. What lives
// here is the part with rules in it: who sees what, and in what order.

export function boardMenuRows({
  isOwner = false,
  archivedCount = 0,
  ghostArmed = false,
  isPinned = false,
} = {}) {
  const rows = [
    { key: 'activity', label: 'Activity' },
    { key: 'labels', label: 'Manage labels' },
  ]

  // Count-gated, exactly as the toolbar button was: a board that has never
  // archived a card should not carry a row reading "Archived cards  0".
  if (archivedCount > 0) {
    rows.push({ key: 'archived', label: 'Archived cards', value: String(archivedCount) })
  }

  // A per-device display preference rather than an action, so it takes the
  // checklist shape — the row IS the setting, and ticking it is the whole
  // interaction. Worded as what it does; "Ghost mode" named a feature the
  // label could not explain, which is why it needed a sentence-long tooltip
  // as an icon.
  rows.push({
    key: 'ghost',
    label: 'Show last move on hover',
    checkbox: true,
    selected: ghostArmed,
  })

  // A member has nothing to rename, pin or delete. Everything above this line
  // they can use, which is why the menu itself is no longer owner-gated.
  if (!isOwner) return rows

  return [
    ...rows,
    { key: 'divider-board', divider: true },
    { key: 'details', label: 'Edit details' },
    { key: 'pin', label: isPinned ? 'Unpin board' : 'Pin board' },
    { key: 'divider-danger', divider: true },
    { key: 'delete', label: 'Delete board', destructive: true },
  ]
}
