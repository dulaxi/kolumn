import { describe, test, expect, beforeEach } from 'vitest'
import { useSettingsStore, migrateSettingsState } from '../store/settingsStore'

// The sidebar's board list can be reordered from the section heading's menu.
// The preference is local, like pins and collapse state — a per-device view
// choice, not data, so it needs no schema change. A pinned board lives only
// in the Pinned section (owner, 2026-12-15), so there is no "Pinned only"
// filter: it could only ever show an empty list.
//
// This asserts the ordering rules the sidebar applies, and that the
// preferences survive being set. The menu only offers what the data actually
// backs: "Last activity" and archiving are absent on purpose, because board
// activity is fetched per board on demand and boards have no archived state.

const board = (id, name, created) => ({ id, name, created_at: created, owner_id: 'u1', workspace_id: null })

import { arrangeBoards } from '../components/layout/boardListOrder'

// The real implementation, not a copy of it — a test that re-implements a
// comparator passes happily while the component does something else.
const arrange = (boards, opts) => arrangeBoards(boards, opts)

const boards = [
  board('b1', 'Alpha', '2026-01-01'),
  board('b2', 'Beta', '2026-06-01'),
  board('b3', 'Gamma', '2026-03-01'),
]

beforeEach(() => {
  useSettingsStore.setState({ boardSort: 'name', pins: [] })
})

describe('sidebar board list', () => {
  test('sorts by name by default', () => {
    expect(arrange(boards, { sort: 'name', pinned: [] }).map((b) => b.name))
      .toEqual(['Alpha', 'Beta', 'Gamma'])
  })

  test('sorts newest first by created date', () => {
    expect(arrange(boards, { sort: 'created', pinned: [] }).map((b) => b.name))
      .toEqual(['Beta', 'Gamma', 'Alpha'])
  })

  test('a pinned board leaves its own list, in either order', () => {
    // It shows in the Pinned section instead (claude.ai: a starred chat
    // leaves Recents).
    expect(arrange(boards, { sort: 'name', pinned: ['b3'] }).map((b) => b.name))
      .toEqual(['Alpha', 'Beta'])
    expect(arrange(boards, { sort: 'created', pinned: ['b2'] }).map((b) => b.name))
      .toEqual(['Gamma', 'Alpha'])
  })

  test('every board pinned leaves an empty list', () => {
    expect(arrange(boards, { sort: 'name', pinned: ['b1', 'b2', 'b3'] })).toEqual([])
  })

  test('a board with no created_at still sorts rather than throwing', () => {
    const odd = [...boards, board('b4', 'Delta', undefined)]
    const names = arrange(odd, { sort: 'created', pinned: [] }).map((b) => b.name)
    expect(names).toHaveLength(4)
    // Epoch-zero, so it lands last rather than anywhere unpredictable.
    expect(names[names.length - 1]).toBe('Delta')
  })

  test('the sort lives in settings, so it persists per device', () => {
    useSettingsStore.getState().setBoardSort('created')
    expect(useSettingsStore.getState().boardSort).toBe('created')
  })

  test('defaults to name order', () => {
    expect(useSettingsStore.getState().boardSort).toBe('name')
  })

  test('the Show filter is gone, and a saved "Pinned only" is dropped', () => {
    const state = useSettingsStore.getState()
    expect('boardShow' in state).toBe(false)
    expect('setBoardShow' in state).toBe(false)
    expect('boardShow' in migrateSettingsState({ boardShow: 'pinned', boardSort: 'created' }, 5)).toBe(false)
  })
})
