import { describe, test, expect, vi, beforeEach } from 'vitest'

// Same chainable supabase mock as boardCardsLoading.test.js.
vi.mock('../lib/supabase', () => {
  const { createMockSupabase } = require('./mocks/supabase')
  return { supabase: createMockSupabase() }
})
vi.mock('../utils/logger', () => ({ logError: vi.fn() }))
vi.mock('../utils/toast', () => ({
  showToast: new Proxy({}, { get: () => vi.fn() }),
}))

import { useBoardStore } from '../store/boardStore'
import { supabase } from '../lib/supabase'

// Answer per table; anything else gets an empty list.
function answer(byTable) {
  supabase.from.mockImplementation((table) =>
    supabase._createQueryBuilder({ data: byTable[table] ?? [], error: null }))
}
const calledFor = (table) => supabase.from.mock.calls.some(([t]) => t === table)

const col = (id, board_id) => ({ id, board_id, title: id, position: 0 })

beforeEach(() => {
  vi.clearAllMocks()
  useBoardStore.setState({
    subscriptions: [],
    activeBoardId: 'plain',
    boards: {
      agent: { id: 'agent', name: 'Agent board', agent_session_id: 's1' },
      plain: { id: 'plain', name: 'Plain board', agent_session_id: null },
    },
    columns: { 'col-a': col('col-a', 'agent'), 'col-p': col('col-p', 'plain') },
    cards: {},
    cardLabels: {},
    _loadedBoardCards: new Set(),
    _loadingBoardCards: new Set(),
  })
})

// Cards and columns stream only for the active board, so an agent session
// board you left keeps changing out of sight.
describe('returning to an agent session board', () => {
  test('refetches its cards: changed ones update, gone ones go, archived and drafts stay', async () => {
    useBoardStore.setState({
      _loadedBoardCards: new Set(['agent', 'plain']),
      cards: {
        moved: { id: 'moved', board_id: 'agent', column_id: 'col-todo', archived: false },
        gone: { id: 'gone', board_id: 'agent', column_id: 'col-todo', archived: false },
        shelved: { id: 'shelved', board_id: 'agent', column_id: 'col-todo', archived: true },
        'temp-1': { id: 'temp-1', board_id: 'agent', column_id: 'col-todo', archived: false },
        other: { id: 'other', board_id: 'plain', column_id: 'col-p', archived: false },
      },
    })
    answer({
      cards: [
        { id: 'moved', board_id: 'agent', column_id: 'col-done', archived: false },
        { id: 'new', board_id: 'agent', column_id: 'col-todo', archived: false },
      ],
    })
    useBoardStore.getState().setActiveBoard('agent')
    // A silent refresh: the cards on screen stay until the new ones land.
    expect(useBoardStore.getState()._loadingBoardCards.has('agent')).toBe(false)
    await vi.waitFor(() => expect(useBoardStore.getState().cards.new).toBeTruthy())
    const { cards } = useBoardStore.getState()
    expect(cards.moved.column_id).toBe('col-done')
    expect(cards.gone).toBeUndefined()
    expect(cards.shelved).toBeTruthy()
    expect(cards['temp-1']).toBeTruthy()
    expect(cards.other).toBeTruthy()
    expect(useBoardStore.getState()._loadedBoardCards.has('agent')).toBe(true)
  })

  test('a plain board already loaded is not refetched', async () => {
    useBoardStore.setState({ activeBoardId: 'agent', _loadedBoardCards: new Set(['agent', 'plain']) })
    answer({})
    useBoardStore.getState().setActiveBoard('plain')
    await Promise.resolve()
    expect(calledFor('cards')).toBe(false)
  })
})

describe('activating a board with no columns loaded', () => {
  test('fetches and merges its columns', async () => {
    useBoardStore.setState({ columns: { 'col-p': col('col-p', 'plain') } })
    answer({ columns: [col('col-a1', 'agent'), col('col-a2', 'agent')] })
    useBoardStore.getState().setActiveBoard('agent')
    await vi.waitFor(() => expect(useBoardStore.getState().columns['col-a2']).toBeTruthy())
    expect(useBoardStore.getState().columns['col-a1'].board_id).toBe('agent')
    expect(useBoardStore.getState().columns['col-p']).toBeTruthy()
  })

  test('a board that has its columns does not refetch them', async () => {
    useBoardStore.setState({ _loadedBoardCards: new Set(['agent', 'plain']) })
    answer({})
    useBoardStore.getState().setActiveBoard('plain')
    await Promise.resolve()
    expect(calledFor('columns')).toBe(false)
  })
})
