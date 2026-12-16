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
  // settings-row shape Menu.Item already has — "Ghost mode ......... On" —
  // rather than the checklist shape. The row is named for the feature, not
  // described by what it does: a checkbox whose label is a sentence reads as
  // one item in a list of options, and this is a single named setting.
  //
  // `armed` duplicates what `value` says, for the icon. It is deliberately not
  // `selected`, which Menu.Item renders as a trailing checkmark and would put
  // two different state indicators on one row.
  rows.push({
    key: 'ghost',
    label: 'Ghost mode',
    value: ghostArmed ? 'On' : 'Off',
    armed: ghostArmed,
  })

  // A member has nothing to rename, pin or delete. Everything above this line
  // they can use, which is why the menu itself is no longer owner-gated.
  if (!isOwner) return rows

  return [
    ...rows,
    { key: 'divider-board', divider: true },
    { key: 'details', label: 'Edit details' },
    { key: 'pin', label: isPinned ? 'Unpin board' : 'Pin board' },
    // A submenu, not an action: BoardSelector fills it with your projects.
    // Owner-only because the DB only lets the owner set boards.project_id.
    { key: 'project', label: 'Move to project', sub: true },
    // Reversible, so above the divider; the sidebar's ⋯ menu has it too.
    { key: 'archive', label: 'Archive board' },
    { key: 'divider-danger', divider: true },
    { key: 'delete', label: 'Delete board', destructive: true },
  ]
}
