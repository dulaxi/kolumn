import { describe, test, expect } from 'vitest'
import { boardMenuRows } from '../components/board/boardMenuRows'

// The board's ⋮ menu absorbed four controls that used to be toolbar buttons —
// Activity, Manage labels, Archived cards and ghost mode. All four were
// reachable by any member while they were buttons, and the menu they moved
// into was owner-only, so the permission gate is the thing most likely to
// regress here and the thing these tests are actually about.

const keys = (opts) => boardMenuRows(opts).map((r) => r.key)

describe('boardMenuRows', () => {
  test('a member keeps every control that used to be a toolbar button', () => {
    const k = keys({ isOwner: false, archivedCount: 3 })
    expect(k).toEqual(['activity', 'labels', 'archived', 'ghost'])
  })

  test('a member is offered nothing that acts on the board itself', () => {
    const k = keys({ isOwner: false, archivedCount: 3 })
    expect(k).not.toContain('details')
    expect(k).not.toContain('pin')
    expect(k).not.toContain('delete')
    // And no trailing divider left behind by the rows that were withheld.
    expect(boardMenuRows({ isOwner: false }).some((r) => r.divider)).toBe(false)
  })

  test('an owner gets the board rows after the contents rows, destructive last', () => {
    const k = keys({ isOwner: true, archivedCount: 1 })
    expect(k).toEqual([
      'activity', 'labels', 'archived', 'ghost',
      'divider-board', 'details', 'pin', 'project', 'archive',
      'divider-danger', 'delete',
    ])
    expect(k[k.length - 1]).toBe('delete')
  })

  test('the archived row appears only when there is something archived', () => {
    expect(keys({ isOwner: true, archivedCount: 0 })).not.toContain('archived')
    expect(keys({ isOwner: true })).not.toContain('archived')
    const row = boardMenuRows({ isOwner: true, archivedCount: 12 }).find((r) => r.key === 'archived')
    // Rendered on the right of the row as a value, not baked into the label.
    expect(row.value).toBe('12')
    expect(row.label).toBe('Archived cards')
  })

  test('ghost mode is a named setting row, not a checklist entry', () => {
    const ghost = (armed) => boardMenuRows({ isOwner: true, ghostArmed: armed }).find((r) => r.key === 'ghost')
    // Named for the feature. A label that is a sentence reads as one option in
    // a list; this is a single setting with a name and a state.
    expect(ghost(false).label).toBe('Ghost mode')
    expect(ghost(false).value).toBe('Off')
    expect(ghost(true).value).toBe('On')
    expect(ghost(true).armed).toBe(true)
  })

  test('ghost mode shows its state one way only', () => {
    // `selected` would render a trailing checkmark alongside the On/Off value,
    // and `checkbox` would swap the icon out for a box — either would put two
    // state indicators on one row.
    const ghost = boardMenuRows({ isOwner: true, ghostArmed: true }).find((r) => r.key === 'ghost')
    expect(ghost.checkbox).toBeUndefined()
    expect(ghost.selected).toBeUndefined()
  })

  test('pin names the action it will perform, not the current state', () => {
    const pin = (isPinned) => boardMenuRows({ isOwner: true, isPinned }).find((r) => r.key === 'pin')
    expect(pin(false).label).toBe('Pin board')
    expect(pin(true).label).toBe('Unpin board')
  })

  test('only delete is destructive', () => {
    const destructive = boardMenuRows({ isOwner: true, archivedCount: 2 })
      .filter((r) => r.destructive)
      .map((r) => r.key)
    expect(destructive).toEqual(['delete'])
  })
})
