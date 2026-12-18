import { describe, test, expect, vi, beforeEach } from 'vitest'

// Board archive (owner, 2026-12-15): an archived board leaves the store's
// `boards` map, so every list (sidebar, search, project pages, Pinned) drops
// it without a filter of its own. It sits in `archivedBoards` until restored.

vi.mock('../lib/supabase', () => {
  const { createMockSupabase } = require('./mocks/supabase')
  return { supabase: createMockSupabase() }
})
vi.mock('../utils/logger', () => ({ logError: vi.fn(), logInfo: vi.fn() }))
vi.mock('../utils/toast', () => ({
  showToast: { error: vi.fn(), warn: vi.fn(), success: vi.fn(), info: vi.fn(), delete: vi.fn(), restore: vi.fn(), undoable: vi.fn() },
}))

import { useBoardStore } from '../store/boardStore'
import { useAuthStore } from '../store/authStore'
import { supabase } from '../lib/supabase'
import { showToast } from '../utils/toast'
import { mergeBoardChange } from '../store/boardStore/helpers'

const real = useBoardStore.getState()
const board = (id, extra = {}) => ({ id, name: id, owner_id: 'u1', workspace_id: null, archived_at: null, ...extra })

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  supabase.from.mockImplementation(() => supabase._queryBuilder)
  useAuthStore.setState({ user: { id: 'u1' }, session: null, profile: null, markOnboardingStep: vi.fn() })
  useBoardStore.setState({
    boards: {}, archivedBoards: {}, columns: {}, cards: {}, labels: {}, cardLabels: {},
    activeBoardId: null, subscriptions: [],
    _loadedBoardCards: new Set(), _loadingBoardCards: new Set(), _allCardsLoaded: false,
    fetchBoardCards: vi.fn(),
    subscribeToBoards: real.subscribeToBoards,
  })
})

describe('fetchBoards', () => {
  test('puts archived boards aside, with none of their columns', async () => {
    supabase.from.mockImplementation((table) => supabase._createQueryBuilder(
      table === 'boards'
        ? { data: [board('A'), board('B', { archived_at: '2026-12-15T00:00:00Z' })], error: null }
        : table === 'columns'
          ? { data: [{ id: 'ca', board_id: 'A' }, { id: 'cb', board_id: 'B' }], error: null }
          : { data: [], error: null },
    ))
    await useBoardStore.getState().fetchBoards()
    const s = useBoardStore.getState()
    expect(Object.keys(s.boards)).toEqual(['A'])
    expect(Object.keys(s.archivedBoards)).toEqual(['B'])
    expect(Object.keys(s.columns)).toEqual(['ca'])
    expect(s.activeBoardId).toBe('A')
  })
})

describe('archiveBoard', () => {
  test('moves the board aside with its columns and cards, and offers Undo', async () => {
    useBoardStore.setState({
      boards: { A: board('A'), B: board('B') },
      columns: { ca: { id: 'ca', board_id: 'A' }, cb: { id: 'cb', board_id: 'B' } },
      cards: { k1: { id: 'k1', board_id: 'A' }, k2: { id: 'k2', board_id: 'B' } },
      activeBoardId: 'A',
      _loadedBoardCards: new Set(['A', 'B']),
    })
    await useBoardStore.getState().archiveBoard('A')
    const s = useBoardStore.getState()
    expect(Object.keys(s.boards)).toEqual(['B'])
    expect(s.archivedBoards.A.archived_at).toBeTruthy()
    expect(Object.keys(s.columns)).toEqual(['cb'])
    expect(Object.keys(s.cards)).toEqual(['k2'])
    expect(s._loadedBoardCards.has('A')).toBe(false)
    expect(s.activeBoardId).toBe('B')
    expect(supabase._queryBuilder.update).toHaveBeenCalledWith({ archived_at: expect.any(String) })
    expect(showToast.undoable).toHaveBeenCalledWith('Board archived', expect.any(Function))
  })

  test('a failed archive puts everything back', async () => {
    supabase.from.mockImplementation(() => supabase._createQueryBuilder({ data: null, error: { message: 'no' } }))
    useBoardStore.setState({
      boards: { A: board('A') },
      columns: { ca: { id: 'ca', board_id: 'A' } },
      cards: { k1: { id: 'k1', board_id: 'A' } },
      activeBoardId: 'A',
    })
    await useBoardStore.getState().archiveBoard('A')
    const s = useBoardStore.getState()
    expect(Object.keys(s.boards)).toEqual(['A'])
    expect(s.archivedBoards).toEqual({})
    expect(Object.keys(s.columns)).toEqual(['ca'])
    expect(Object.keys(s.cards)).toEqual(['k1'])
    expect(s.activeBoardId).toBe('A')
    expect(showToast.error).toHaveBeenCalled()
    expect(showToast.undoable).not.toHaveBeenCalled()
  })
})

describe('restoreBoard', () => {
  test('brings the board back with its columns; cross-board cards reload', async () => {
    supabase.from.mockImplementation((table) => supabase._createQueryBuilder(
      table === 'columns' ? { data: [{ id: 'ca', board_id: 'A' }], error: null } : { data: null, error: null },
    ))
    useBoardStore.setState({
      archivedBoards: { A: board('A', { archived_at: '2026-12-15T00:00:00Z' }) },
      _allCardsLoaded: true,
    })
    await useBoardStore.getState().restoreBoard('A')
    const s = useBoardStore.getState()
    expect(s.archivedBoards).toEqual({})
    expect(s.boards.A.archived_at).toBeNull()
    expect(s.columns.ca).toBeTruthy()
    expect(s._allCardsLoaded).toBe(false)
  })
})

describe('deleteArchivedBoard', () => {
  test('takes it off the archived list straight away (undo window open)', () => {
    useBoardStore.setState({ archivedBoards: { A: board('A', { archived_at: 'x' }) } })
    useBoardStore.getState().deleteArchivedBoard('A')
    expect(useBoardStore.getState().archivedBoards).toEqual({})
  })
})

describe('mergeBoardChange (realtime)', () => {
  const state = (extra = {}) => ({ boards: {}, archivedBoards: {}, columns: {}, cards: {}, ...extra })

  test('a board archived elsewhere leaves boards, with its columns and cards', () => {
    const next = mergeBoardChange(
      state({ boards: { A: board('A') }, columns: { ca: { id: 'ca', board_id: 'A' } }, cards: { k: { id: 'k', board_id: 'A' } } }),
      board('A', { archived_at: 'x' }),
    )
    expect(next.boards).toEqual({})
    expect(next.archivedBoards.A).toBeTruthy()
    expect(next.columns).toEqual({})
    expect(next.cards).toEqual({})
    expect(next.restored).toBe(false)
  })

  test('a board restored elsewhere comes back and says so', () => {
    const next = mergeBoardChange(state({ archivedBoards: { A: board('A', { archived_at: 'x' }) } }), board('A'))
    expect(next.boards.A).toBeTruthy()
    expect(next.archivedBoards).toEqual({})
    expect(next.restored).toBe(true)
  })

  test('a board in neither map is new: added, so the handler fetches its columns', () => {
    const next = mergeBoardChange(state({ boards: { A: board('A') } }), board('B'))
    expect(next.boards.B).toBeTruthy()
    expect(next.added).toBe(true)
    expect(next.restored).toBe(false)
  })

  test('an update to a known board is not added', () => {
    expect(mergeBoardChange(state({ boards: { A: board('A') } }), board('A')).added).toBe(false)
  })

  test('the realtime handler calls fetchBoards for an added board', () => {
    let handler
    const channel = { on: vi.fn((_t, f, cb) => { if (f.table === 'boards') handler = cb; return channel }), subscribe: vi.fn(() => channel) }
    supabase.channel.mockReturnValue(channel)
    const fetchBoards = vi.fn()
    useBoardStore.setState({ fetchBoards, boards: { A: board('A') } })
    useBoardStore.getState().subscribeToBoards()
    handler({ eventType: 'INSERT', new: board('B') })
    expect(fetchBoards).toHaveBeenCalledTimes(1)
    handler({ eventType: 'UPDATE', new: board('B', { name: 'x' }) })
    expect(fetchBoards).toHaveBeenCalledTimes(1)
  })

  test('an ordinary update is a plain upsert', () => {
    const next = mergeBoardChange(state({ boards: { A: board('A') } }), board('A', { name: 'Renamed' }))
    expect(next.boards.A.name).toBe('Renamed')
    expect(next.restored).toBe(false)
  })
})
