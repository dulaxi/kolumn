import { describe, test, expect, vi, beforeEach } from 'vitest'

// A board picked while fetchBoards is in flight (a ?board= link applied by
// BoardsPage, a sidebar click) must survive that fetch landing. In dev,
// StrictMode runs useAppData's load twice, so a second fetchBoards resolves
// after BoardsPage switched to the linked board and used to put the
// localStorage-restored board back — the URL then followed it.

vi.mock('../lib/supabase', () => {
  const { createMockSupabase } = require('./mocks/supabase')
  return { supabase: createMockSupabase() }
})
vi.mock('../utils/logger', () => ({ logError: vi.fn() }))
vi.mock('../utils/toast', () => ({
  showToast: { error: vi.fn(), warn: vi.fn(), success: vi.fn(), info: vi.fn() },
}))

import { useBoardStore } from '../store/boardStore'
import { supabase } from '../lib/supabase'

const BOARDS = [
  { id: 'welcome', name: 'Welcome', created_at: '2026-12-01' },
  { id: 'launch', name: 'Launch site', created_at: '2026-12-02' },
]
const CARDS = [
  { id: 'c-w', board_id: 'welcome', title: 'w', position: 0 },
  { id: 'c-l', board_id: 'launch', title: 'l', position: 0 },
]

function mockTables(gate) {
  supabase.from.mockImplementation((table) => {
    let boardFilter = null
    const data = table === 'boards' ? BOARDS : []
    const b = supabase._createQueryBuilder({ data, error: null })
    if (table === 'cards') {
      b.eq = vi.fn((col, val) => { if (col === 'board_id') boardFilter = val; return b })
      b.then = (resolve) => gate.then(() => resolve({
        data: CARDS.filter((c) => !boardFilter || c.board_id === boardFilter), error: null,
      }))
    }
    return b
  })
}

describe('fetchBoards keeps a board picked while it was loading', () => {
  beforeEach(() => {
    useBoardStore.setState({
      boards: {}, columns: {}, cards: {}, cardLabels: {}, labels: {},
      activeBoardId: null, loading: true,
      _loadedBoardCards: new Set(), _loadingBoardCards: new Set(), _allCardsLoaded: false,
    })
    localStorage.clear()
    localStorage.setItem('kolumn_active_board', 'welcome')
  })

  test('a board chosen mid-fetch stays active and gets its cards', async () => {
    let open
    const gate = new Promise((r) => { open = r })
    mockTables(gate)

    const pending = useBoardStore.getState().fetchBoards()
    // Let fetchBoards resolve the boards and pick the restored board, then
    // park on its cards query.
    await new Promise((r) => setTimeout(r, 0))
    useBoardStore.getState().setActiveBoard('launch')
    open()
    await pending
    await new Promise((r) => setTimeout(r, 0))

    const s = useBoardStore.getState()
    expect(s.activeBoardId).toBe('launch')
    expect(s.cards['c-l']).toBeTruthy()
    expect(s._loadedBoardCards.has('launch')).toBe(true)
  })

  // Audit B22: a refetch while "All boards" is open keeps All boards, even
  // when localStorage still names a single board.
  test('a refetch on All boards stays on All boards', async () => {
    mockTables(Promise.resolve())
    const asked = []
    const from = supabase.from.getMockImplementation()
    supabase.from.mockImplementation((table) => {
      const q = from(table)
      if (table === 'cards') {
        const eq = q.eq
        q.eq = vi.fn((col, val) => { if (col === 'board_id') asked.push(val); return eq(col, val) })
      }
      return q
    })
    useBoardStore.setState({ activeBoardId: '__all__' })
    await useBoardStore.getState().fetchBoards()
    expect(useBoardStore.getState().activeBoardId).toBe('__all__')
    // and it didn't fetch the remembered single board's cards for nothing
    expect(asked).toEqual([])
  })

  test('with no mid-fetch pick, the restored board still wins', async () => {
    mockTables(Promise.resolve())
    await useBoardStore.getState().fetchBoards()
    expect(useBoardStore.getState().activeBoardId).toBe('welcome')
  })
})
