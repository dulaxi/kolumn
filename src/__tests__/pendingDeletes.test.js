import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('../lib/supabase', () => {
  const { createMockSupabase } = require('./mocks/supabase')
  return { supabase: createMockSupabase() }
})
vi.mock('../utils/logger', () => ({ logError: vi.fn(), logInfo: vi.fn() }))
vi.mock('../utils/toast', () => ({
  showToast: { error: vi.fn(), warn: vi.fn(), success: vi.fn(), info: vi.fn(), delete: vi.fn(), restore: vi.fn(), dismiss: vi.fn() },
}))

import { useBoardStore } from '../store/boardStore'
import { mergeCardEcho, undoableDelete, _pendingDeletes } from '../store/boardStore/helpers'
import { showToast } from '../utils/toast'

const card = { id: 'c1', board_id: 'b1', column_id: 'col', position: 0, title: 'x', updated_at: '2026-12-12T10:00:00Z' }

describe('echoes during the undo window (audit B23)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    useBoardStore.setState({ cards: { c1: card }, boards: { b1: { id: 'b1' } }, _tempIdMap: {} })
  })
  afterEach(() => vi.useRealTimers())

  test('an UPDATE for a card being deleted does not bring it back', async () => {
    const p = useBoardStore.getState().deleteCard('c1')
    expect(useBoardStore.getState().cards.c1).toBeUndefined()
    const echo = { eventType: 'UPDATE', new: { ...card, title: 'edited elsewhere', updated_at: '2026-12-12T10:00:03Z' } }
    useBoardStore.setState((s) => mergeCardEcho(s, echo))
    expect(useBoardStore.getState().cards.c1).toBeUndefined()
    await vi.advanceTimersByTimeAsync(5100)
    await p
    expect(_pendingDeletes.has('c1')).toBe(false)
  })
})

describe('undoableDelete toasts (audit B24)', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.clearAllMocks() })
  afterEach(() => vi.useRealTimers())

  test('two deletes in the same millisecond get their own toast and undo', async () => {
    vi.setSystemTime(new Date(2026, 11, 12, 10, 0, 0, 0))
    const first = undoableDelete('Task deleted — undo?')
    const second = undoableDelete('Task deleted — undo?')
    const [id1, id2] = showToast.delete.mock.calls.map((c) => c[1].id)
    expect(id1).not.toBe(id2)
    window.dispatchEvent(new CustomEvent(`kolumn:undo:${id1}`))
    await expect(first).resolves.toBe(false)
    await vi.advanceTimersByTimeAsync(5000)
    await expect(second).resolves.toBe(true)
  })
})
