import { describe, test, expect, beforeEach } from 'vitest'
import { migrateSettingsState, useSettingsStore } from '../store/settingsStore'
import { pinnedBoardIds, visiblePins } from '../store/pins'

beforeEach(() => useSettingsStore.setState({ pins: [] }))

describe('migrateSettingsState', () => {
  test('maps favoriteBoards to ordered board pins and removes the old key', () => {
    const out = migrateSettingsState({ favoriteBoards: ['a', 'b'], theme: 'dark' })
    expect(out.pins).toEqual([{ kind: 'board', id: 'a' }, { kind: 'board', id: 'b' }])
    expect('favoriteBoards' in out).toBe(false)
    expect(out.theme).toBe('dark')
  })

  test('keeps the theme and font branches', () => {
    const out = migrateSettingsState({ theme: 'default', font: 'sf-mono', favoriteBoards: [] })
    expect(out.theme).toBe('light')
    expect(out.font).toBe('jetbrains-mono')
    expect(out.pins).toEqual([])
  })

  test('leaves existing pins alone', () => {
    const pins = [{ kind: 'project', id: 'p1' }]
    expect(migrateSettingsState({ pins }).pins).toEqual(pins)
  })
})

describe('togglePin', () => {
  test('twice leaves nothing', () => {
    useSettingsStore.getState().togglePin('project', 'p1')
    expect(useSettingsStore.getState().isPinned('project', 'p1')).toBe(true)
    useSettingsStore.getState().togglePin('project', 'p1')
    expect(useSettingsStore.getState().pins).toEqual([])
  })

  test('order is the order of pinning; kinds do not collide', () => {
    const t = (k, i) => useSettingsStore.getState().togglePin(k, i)
    t('board', 'x'); t('project', 'x'); t('board', 'a')
    expect(useSettingsStore.getState().pins).toEqual([
      { kind: 'board', id: 'x' }, { kind: 'project', id: 'x' }, { kind: 'board', id: 'a' },
    ])
    expect(pinnedBoardIds(useSettingsStore.getState().pins)).toEqual(['x', 'a'])
  })
})

describe('visiblePins', () => {
  const pins = [
    { kind: 'project', id: 'p1' }, { kind: 'project', id: 'p2' }, { kind: 'project', id: 'gone' },
    { kind: 'board', id: 'b1' }, { kind: 'board', id: 'bgone' },
  ]
  const projects = { p1: { id: 'p1', archivedAt: null }, p2: { id: 'p2', archivedAt: '2026-01-01' } }
  const boards = { b1: { id: 'b1' } }

  test('drops archived or missing projects and missing boards', () => {
    expect(visiblePins(pins, { projects, boards })).toEqual([
      { kind: 'project', id: 'p1' }, { kind: 'board', id: 'b1' },
    ])
  })
})
