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
import { useAuthStore } from '../store/authStore'
import { supabase } from '../lib/supabase'

const card = (id, column_id, position, extra = {}) => ({
  id, board_id: 'b1', column_id, position, title: id, priority: 'medium',
  completed: false, archived: false, updated_at: '2026-12-12T10:00:00Z', ...extra,
})

beforeEach(() => {
  vi.clearAllMocks()
  supabase.from.mockImplementation(() => supabase._queryBuilder)
  supabase.rpc.mockResolvedValue({ data: null, error: null })
  useAuthStore.setState({ user: { id: 'u1' }, profile: null, markOnboardingStep: vi.fn() })
  useBoardStore.setState({
    boards: { b1: { id: 'b1', name: 'B', next_task_number: 1 } },
    columns: {
      todo: { id: 'todo', board_id: 'b1', title: 'To do', position: 0 },
      done: { id: 'done', board_id: 'b1', title: 'Done', position: 1 },
    },
    cards: {}, cardLabels: {}, labels: {}, _tempIdMap: {},
  })
})

describe('edits to a temp card survive the swap (audit B10)', () => {
  test('an icon and a move made before the insert returns are kept and written', async () => {
    let releaseInsert
    const gate = new Promise((r) => { releaseInsert = r })
    const updates = []
    supabase.from.mockImplementation(() => {
      let mode = null
      const b = {
        insert() { mode = 'insert'; return b },
        update(p) { mode = 'update'; updates.push(p); return b },
        select() { if (!mode) mode = 'select'; return b },
        eq() { return b },
        single() {
          return gate.then(() => ({ data: card('real-1', 'todo', 0, { title: 'Draft' }), error: null }))
        },
        then(resolve) { return Promise.resolve({ data: [], error: null }).then(resolve) },
      }
      return b
    })
    const tempId = await useBoardStore.getState().addCard('b1', 'todo', { title: 'Draft' })
    useBoardStore.getState().updateCard(tempId, { icon: 'Star' })
    useBoardStore.getState().moveCardLocal('b1', 'todo', 'done', 0, 0)
    releaseInsert()
    await vi.waitFor(() => expect(useBoardStore.getState().cards['real-1']).toBeTruthy())
    await vi.waitFor(() => expect(updates.length).toBeGreaterThan(0))
    const real = useBoardStore.getState().cards['real-1']
    expect(real).toMatchObject({ icon: 'Star', column_id: 'done' })
    expect(updates[0]).toMatchObject({ icon: 'Star', column_id: 'done' })
  })
})

describe('new positions go past the highest (audit B11)', () => {
  test('addCard after a delete does not reuse a held position', async () => {
    useBoardStore.setState({ cards: { b: card('b', 'todo', 1), c: card('c', 'todo', 2) } })
    const id = await useBoardStore.getState().addCard('b1', 'todo', { title: 'New' })
    expect(useBoardStore.getState().cards[id].position).toBe(3)
  })

  test('addColumn after a delete does not reuse a held position', async () => {
    useBoardStore.setState({
      columns: {
        b: { id: 'b', board_id: 'b1', title: 'B', position: 1 },
        c: { id: 'c', board_id: 'b1', title: 'C', position: 2 },
      },
    })
    const builder = supabase._createQueryBuilder({ data: null, error: { message: 'x' } })
    supabase.from.mockReturnValue(builder)
    await useBoardStore.getState().addColumn('b1', 'New')
    expect(builder.insert).toHaveBeenCalledWith(expect.objectContaining({ position: 3 }))
  })
})

describe('updateCard / completeCard rollback (audit B13, B14)', () => {
  test('a failed edit rolls back only its own fields', async () => {
    useBoardStore.setState({ cards: { c1: card('c1', 'todo', 0, { title: 'Old', priority: 'low' }) } })
    let fail
    const gate = new Promise((r) => { fail = r })
    supabase.from.mockImplementationOnce(() => {
      const b = { update() { return b }, eq() { return gate } }
      return b
    })
    const p = useBoardStore.getState().updateCard('c1', { title: 'New' })
    // Another edit lands (and succeeds) while the title write is in flight.
    await useBoardStore.getState().updateCard('c1', { priority: 'high' })
    fail({ error: { message: 'denied' } })
    await p
    const c1 = useBoardStore.getState().cards.c1
    expect(c1.title).toBe('Old')
    expect(c1.priority).toBe('high')
  })

  test('a failed completion toggle leaves other edits alone', async () => {
    useBoardStore.setState({ cards: { c1: card('c1', 'todo', 0, { title: 'Old' }) }, _completingCards: new Set() })
    let fail
    const gate = new Promise((r) => { fail = r })
    supabase.from.mockImplementationOnce(() => {
      const b = { update() { return b }, eq() { return gate } }
      return b
    })
    const p = useBoardStore.getState().completeCard('c1')
    await useBoardStore.getState().updateCard('c1', { title: 'Renamed' })
    fail({ error: { message: 'denied' } })
    await p
    const c1 = useBoardStore.getState().cards.c1
    expect(c1.completed).toBe(false)
    expect(c1.title).toBe('Renamed')
  })

  test('updating a card that is gone does not create a ghost (audit B14)', async () => {
    await useBoardStore.getState().updateCard('gone', { title: 'x' })
    expect(useBoardStore.getState().cards.gone).toBeUndefined()
  })
})

describe('label rollbacks (audit B12)', () => {
  test('a failed label removal puts the label back', async () => {
    useBoardStore.setState({ cardLabels: { c1: new Set(['L1']) }, labels: { L1: { id: 'L1', text: 'bug' } } })
    supabase.from.mockReturnValue(supabase._createQueryBuilder({ data: null, error: { message: 'denied' } }))
    await useBoardStore.getState().removeLabelFromCard('c1', 'L1')
    expect(useBoardStore.getState().cardLabels.c1.has('L1')).toBe(true)
  })

  test('a failed label delete restores that label without undoing others', async () => {
    useBoardStore.setState({
      labels: { L1: { id: 'L1', text: 'bug' }, L2: { id: 'L2', text: 'ui' } },
      cardLabels: { c1: new Set(['L1']) },
    })
    let fail
    const gate = new Promise((r) => { fail = r })
    supabase.from.mockImplementationOnce(() => {
      const b = { delete() { return b }, eq() { return gate } }
      return b
    })
    const p = useBoardStore.getState().deleteLabel('L1')
    // Meanwhile L2 is renamed locally.
    useBoardStore.setState((s) => ({ labels: { ...s.labels, L2: { ...s.labels.L2, text: 'design' } } }))
    fail({ error: { message: 'denied' } })
    await p
    const s = useBoardStore.getState()
    expect(s.labels.L1).toBeTruthy()
    expect(s.cardLabels.c1.has('L1')).toBe(true)
    expect(s.labels.L2.text).toBe('design')
  })
})
