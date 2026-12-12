import { describe, test, expect, vi, beforeEach } from 'vitest'

vi.mock('../lib/supabase', () => {
  const { createMockSupabase } = require('./mocks/supabase')
  return { supabase: createMockSupabase() }
})
vi.mock('../utils/logger', () => ({ logError: vi.fn(), logInfo: vi.fn() }))
vi.mock('../utils/toast', () => ({
  showToast: { error: vi.fn(), warn: vi.fn(), success: vi.fn(), info: vi.fn() },
}))

import { useBoardStore } from '../store/boardStore'
import { supabase } from '../lib/supabase'
import { addRecurrenceInterval, localToday } from '../utils/dateUtils'

describe('dates are local days (audit B18, B19)', () => {
  test("localToday is the local calendar day, late in the evening too", () => {
    expect(localToday(new Date(2026, 11, 12, 23, 30))).toBe('2026-12-12')
    expect(localToday(new Date(2026, 11, 12, 0, 15))).toBe('2026-12-12')
  })

  test("a 'weeks' recurrence adds weeks, not days", () => {
    const next = addRecurrenceInterval(new Date(2026, 11, 12), 1, 'weeks')
    expect(localToday(next)).toBe('2026-12-19')
  })
})

// A scripted supabase: each from('cards') call is answered by what the step
// chain looks like (claim update, position lookup, insert, ...).
function scripted({ claimed }) {
  const inserts = []
  const updates = []
  supabase.rpc.mockResolvedValue({ data: 7, error: null })
  supabase.from.mockImplementation(() => {
    let mode = null
    let payload = null
    const notCalls = []
    const b = {
      select() { if (!mode) mode = 'select'; return b },
      update(p) { mode = 'update'; payload = p; updates.push(p); return b },
      insert(p) { mode = 'insert'; payload = p; inserts.push(p); return b },
      eq() { return b },
      not(...a) { notCalls.push(a); return b },
      lte() { return b },
      order() { return b },
      limit() { return b },
      maybeSingle() { return Promise.resolve({ data: { position: 4 }, error: null }) },
      single() {
        if (mode === 'insert') return Promise.resolve({ data: { id: 'spawned', ...payload }, error: null })
        return Promise.resolve({ data: { global_task_number: 1 }, error: null })
      },
      then(resolve) {
        // The due-task query (select + not + lte) vs the claim (update + not).
        if (mode === 'select') {
          return Promise.resolve({
            data: [{
              id: 'orig', board_id: 'b1', column_id: 'col', position: 0, title: 'Water plants',
              completed: true, recurrence_interval: 1, recurrence_unit: 'weeks', recurrence_next_due: '2026-12-12',
            }],
            error: null,
          }).then(resolve)
        }
        if (mode === 'update' && notCalls.length) {
          return Promise.resolve({ data: claimed ? [{ id: 'orig' }] : [], error: null }).then(resolve)
        }
        return Promise.resolve({ data: null, error: null }).then(resolve)
      },
    }
    return b
  })
  return { inserts, updates }
}

describe('spawnRecurringTasks (audit B19)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useBoardStore.setState({ boards: { b1: { id: 'b1', next_task_number: 1 } }, cards: {} })
  })

  test('claims the original first, then spawns at the end of the column, a week on', async () => {
    const { inserts, updates } = scripted({ claimed: true })
    await useBoardStore.getState().spawnRecurringTasks()
    expect(updates[0]).toEqual({ recurrence_interval: null, recurrence_unit: null, recurrence_next_due: null })
    expect(inserts).toHaveLength(1)
    expect(inserts[0]).toMatchObject({ position: 5, recurrence_next_due: '2026-12-19', due_date: '2026-12-12T23:59:59' })
    expect(useBoardStore.getState().cards.orig).toBeUndefined()
  })

  test('spawns nothing when another tab already claimed the original', async () => {
    const { inserts } = scripted({ claimed: false })
    await useBoardStore.getState().spawnRecurringTasks()
    expect(inserts).toHaveLength(0)
  })
})
