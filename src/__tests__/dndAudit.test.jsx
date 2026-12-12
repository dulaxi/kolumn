import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

vi.mock('../lib/supabase', () => {
  const { createMockSupabase } = require('./mocks/supabase')
  return { supabase: createMockSupabase() }
})
vi.mock('../utils/logger', () => ({ logError: vi.fn(), logInfo: vi.fn() }))
vi.mock('../utils/toast', () => ({
  showToast: { error: vi.fn(), warn: vi.fn(), success: vi.fn(), info: vi.fn() },
}))

import { renderHook, act, cleanup } from '@testing-library/react'
import { useBoardDnd } from '../hooks/useBoardDnd'
import { useBoardStore } from '../store/boardStore'
import { _dragEchoes } from '../store/boardStore/helpers'
import { supabase } from '../lib/supabase'

const real = useBoardStore.getState()
const card = (id, column_id, position, extra = {}) => ({
  id, board_id: 'b1', column_id, position, title: id, completed: false, archived: false, ...extra,
})
const mouse = { type: 'mousedown' }

beforeEach(() => {
  vi.clearAllMocks()
  supabase.from.mockImplementation(() => supabase._queryBuilder)
  _dragEchoes.dropped = false
  useBoardStore.setState({
    activeBoardId: 'b1',
    columns: {
      todo: { id: 'todo', board_id: 'b1', title: 'To do', position: 0 },
      done: { id: 'done', board_id: 'b1', title: 'Done', position: 1 },
    },
    cards: {},
    _isDragging: false,
    moveCardLocal: real.moveCardLocal,
    persistCardPositions: real.persistCardPositions,
    logCardMove: vi.fn(),
  })
})
afterEach(cleanup)

describe('moveCardLocal ignores archived cards (audit B6)', () => {
  it('moves the visible card the index names, leaving archived ones alone', () => {
    useBoardStore.setState({
      cards: {
        X: card('X', 'todo', 0, { archived: true }),
        A: card('A', 'todo', 1),
        B: card('B', 'todo', 2),
      },
    })
    // Visible list is [A, B]: drag A (index 0) below B (index 1).
    useBoardStore.getState().moveCardLocal('b1', 'todo', 'todo', 0, 1)
    const { cards } = useBoardStore.getState()
    expect(cards.B.position).toBeLessThan(cards.A.position)
    expect(cards.X.position).toBe(0)
  })
})

describe('Esc cancels a drag (audit B7)', () => {
  it('puts a card carried into another column back, completed state included', () => {
    useBoardStore.setState({
      cards: { A: card('A', 'done', 0, { completed: true }), B: card('B', 'todo', 0) },
    })
    const props = renderHook(() => useBoardDnd({ boardId: 'b1' })).result.current.dndContextProps
    act(() => props.onDragStart({ active: { id: 'A' }, activatorEvent: mouse }))
    act(() => props.onDragOver({ active: { id: 'A' }, over: { id: 'todo' } }))
    expect(useBoardStore.getState().cards.A.column_id).toBe('todo')
    act(() => props.onDragCancel())
    const { cards } = useBoardStore.getState()
    expect(cards.A).toMatchObject({ column_id: 'done', position: 0, completed: true })
    expect(cards.B).toMatchObject({ column_id: 'todo', position: 0 })
  })
})

describe('drag persist writes placement, not stale completed (audit B15)', () => {
  it('only the dragged card carries completed', async () => {
    const payloads = []
    supabase.from.mockImplementation(() => {
      const b = {
        update(p) { payloads.push(p); return b },
        select() { return b },
        eq() { return b },
        then(resolve) { return Promise.resolve({ data: [], error: null }).then(resolve) },
      }
      return b
    })
    useBoardStore.setState({ cards: { A: card('A', 'todo', 0), B: card('B', 'todo', 1) } })
    await useBoardStore.getState().persistCardPositions(['A', 'B'], { movedCardId: 'A' })
    expect(payloads).toHaveLength(2)
    expect(payloads.filter((p) => 'completed' in p)).toHaveLength(1)
  })

  it('a drag that dropped a realtime echo refetches the board', async () => {
    const builder = supabase._createQueryBuilder({ data: [], error: null })
    supabase.from.mockReturnValue(builder)
    useBoardStore.setState({ cards: { A: card('A', 'todo', 0) } })
    _dragEchoes.dropped = true
    await useBoardStore.getState().persistCardPositions(['A'], { movedCardId: 'A' })
    expect(builder.select).toHaveBeenCalledWith('*')
    expect(_dragEchoes.dropped).toBe(false)
  })
})

describe('sorted columns (audit B28)', () => {
  it('a same-column drop while sorted does not rewrite manual order', () => {
    useBoardStore.setState({ cards: { A: card('A', 'todo', 0), B: card('B', 'todo', 1) } })
    const persist = vi.fn()
    useBoardStore.setState({ persistCardPositions: persist })
    const props = renderHook(() => useBoardDnd({ boardId: 'b1', sorted: true })).result.current.dndContextProps
    act(() => props.onDragStart({ active: { id: 'A' }, activatorEvent: mouse }))
    act(() => props.onDragEnd({ active: { id: 'A' }, over: { id: 'B' }, delta: { x: 0, y: 40 }, activatorEvent: mouse }))
    const { cards } = useBoardStore.getState()
    expect(cards.A.position).toBe(0)
    expect(cards.B.position).toBe(1)
  })
})
