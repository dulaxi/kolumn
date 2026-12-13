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
import { showToast } from '../utils/toast'
import { ACTIVE_BOARD_KEY } from '../store/boardStore/helpers'

const real = useBoardStore.getState()

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  supabase.from.mockImplementation(() => supabase._queryBuilder)
  useAuthStore.setState({ user: { id: 'u1' }, session: null, profile: null, markOnboardingStep: vi.fn() })
  useBoardStore.setState({
    boards: {}, columns: {}, cards: {}, labels: {}, cardLabels: {},
    activeBoardId: null, subscriptions: [],
    _loadedBoardCards: new Set(), _loadingBoardCards: new Set(), _allCardsLoaded: false,
    fetchBoardCards: real.fetchBoardCards,
    subscribeToBoards: real.subscribeToBoards,
  })
})

describe('active board after delete / create (audit B5)', () => {
  test('deleting the active board activates the fallback through setActiveBoard', () => {
    const fetchBoardCards = vi.fn()
    const subscribeToBoards = vi.fn()
    useBoardStore.setState({
      boards: { A: { id: 'A', name: 'A' }, B: { id: 'B', name: 'B' } },
      activeBoardId: 'A',
      subscriptions: [{}],
      fetchBoardCards,
      subscribeToBoards,
    })
    useBoardStore.getState().deleteBoard('A') // undo window pending; not awaited
    expect(useBoardStore.getState().activeBoardId).toBe('B')
    expect(fetchBoardCards).toHaveBeenCalledWith('B')
    expect(subscribeToBoards).toHaveBeenCalled()
    expect(localStorage.getItem(ACTIVE_BOARD_KEY)).toBe('B')
  })

  test('setActiveBoard(null) forgets the key instead of storing "null"', () => {
    localStorage.setItem(ACTIVE_BOARD_KEY, 'A')
    useBoardStore.getState().setActiveBoard(null)
    expect(localStorage.getItem(ACTIVE_BOARD_KEY)).toBeNull()
  })

  test('addBoard re-subscribes realtime to the new board', async () => {
    const subscribeToBoards = vi.fn()
    useBoardStore.setState({ subscriptions: [{}], subscribeToBoards, fetchBoardCards: vi.fn() })
    supabase.from.mockImplementation((table) => supabase._createQueryBuilder(table === 'columns'
      ? { data: [{ id: 'col', board_id: 'new', title: 'To Do', position: 0 }], error: null }
      : { data: { id: 'new', name: 'N' }, error: null }))
    const id = await useBoardStore.getState().addBoard('N')
    expect(id).toBe('new')
    expect(useBoardStore.getState().activeBoardId).toBe('new')
    expect(subscribeToBoards).toHaveBeenCalled()
  })
})

describe('addBoard column failure (audit B21)', () => {
  test('a failed column insert is reported, not a plain success', async () => {
    useBoardStore.setState({ fetchBoardCards: vi.fn() })
    supabase.from.mockImplementation((table) => {
      if (table === 'columns') return supabase._createQueryBuilder({ data: null, error: { message: 'denied' } })
      return supabase._createQueryBuilder({ data: { id: 'new', name: 'N' }, error: null })
    })
    await useBoardStore.getState().addBoard('N')
    expect(showToast.success).not.toHaveBeenCalled()
    expect(showToast.error).toHaveBeenCalled()
  })
})

describe('fetchBoardCards failure (audit B20)', () => {
  test('tells the user and leaves the board unloaded for a retry', async () => {
    supabase.from.mockImplementation(() => supabase._createQueryBuilder({ data: null, error: { message: 'offline' } }))
    await useBoardStore.getState().fetchBoardCards('B')
    expect(showToast.error).toHaveBeenCalled()
    expect(useBoardStore.getState()._loadedBoardCards.has('B')).toBe(false)
  })
})
