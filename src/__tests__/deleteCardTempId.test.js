import { describe, test, expect, vi, beforeEach } from 'vitest'

vi.mock('../lib/supabase', () => {
  const { createMockSupabase } = require('./mocks/supabase')
  return { supabase: createMockSupabase() }
})
vi.mock('../utils/logger', () => ({ logError: vi.fn(), logInfo: vi.fn() }))
vi.mock('../utils/toast', () => ({
  showToast: { error: vi.fn(), warn: vi.fn(), success: vi.fn(), info: vi.fn(), delete: vi.fn(), restore: vi.fn() },
}))

import { useBoardStore } from '../store/boardStore'
import { supabase } from '../lib/supabase'

// Audit B1: addCard returns a temp id; the quick-add Undo and the inline
// editor's Discard delete by that id after (or while) the insert swaps it
// for the real one.
function trackDeletes() {
  const deleted = []
  supabase.from.mockImplementation(() => {
    let mode = null
    const b = {
      select() { mode = mode || 'select'; return b },
      delete() { mode = 'delete'; return b },
      eq(col, val) { if (mode === 'delete' && col === 'id') deleted.push(val); return b },
      then(resolve) { return Promise.resolve({ data: [], error: null }).then(resolve) },
    }
    return b
  })
  return deleted
}

describe('deleteCard resolves temp ids (audit B1)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useBoardStore.setState({ cards: {}, _tempIdMap: {} })
  })

  test('a temp id already swapped for its real card deletes the real card', async () => {
    const deleted = trackDeletes()
    useBoardStore.setState({
      cards: { 'real-1': { id: 'real-1', board_id: 'b1', column_id: 'c1', title: 'buy milk' } },
      _tempIdMap: { 'temp-1': 'real-1' },
    })
    await useBoardStore.getState().deleteCard('temp-1', { silent: true })
    expect(useBoardStore.getState().cards['real-1']).toBeUndefined()
    expect(deleted).toEqual(['real-1'])
  })

  test('a temp card still being inserted waits for its real id, then deletes it', async () => {
    const deleted = trackDeletes()
    useBoardStore.setState({
      cards: { 'temp-2': { id: 'temp-2', board_id: 'b1', column_id: 'c1', title: 'x', _optimistic: true } },
    })
    const p = useBoardStore.getState().deleteCard('temp-2', { silent: true })
    // The insert lands: the swap maps the id and puts the real card in.
    useBoardStore.setState({
      cards: { 'real-2': { id: 'real-2', board_id: 'b1', column_id: 'c1', title: 'x' } },
      _tempIdMap: { 'temp-2': 'real-2' },
    })
    await p
    expect(useBoardStore.getState().cards['real-2']).toBeUndefined()
    expect(deleted).toEqual(['real-2'])
    expect(deleted).not.toContain('temp-2')
  })

  test('a temp card whose insert failed sends no delete', async () => {
    vi.useFakeTimers()
    try {
      const deleted = trackDeletes()
      useBoardStore.setState({
        cards: { 'temp-3': { id: 'temp-3', board_id: 'b1', column_id: 'c1', title: 'x', _optimistic: true } },
      })
      const p = useBoardStore.getState().deleteCard('temp-3', { silent: true })
      // Hidden at once, before the insert has answered.
      expect(useBoardStore.getState().cards['temp-3']).toBeUndefined()
      // The insert failed: never mapped.
      await vi.advanceTimersByTimeAsync(5000)
      await p
      expect(deleted).toEqual([])
    } finally {
      vi.useRealTimers()
    }
  })
})
