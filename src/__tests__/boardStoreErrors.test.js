import { describe, test, expect, vi, beforeEach } from 'vitest'

// Mock supabase before importing stores — reuses the shared chainable
// query-builder mock (see errorStates.test.js for the same pattern).
vi.mock('../lib/supabase', () => {
  const { createMockSupabase } = require('./mocks/supabase')
  return { supabase: createMockSupabase() }
})

// Mock logger to suppress expected error output during these tests
vi.mock('../utils/logger', () => ({
  logError: vi.fn(),
}))

// Mock toast so we can assert on calls without rendering react-hot-toast
vi.mock('../utils/toast', () => ({
  showToast: {
    error: vi.fn(),
    warn: vi.fn(),
    success: vi.fn(),
    restore: vi.fn(),
    archive: vi.fn(),
    delete: vi.fn(),
    info: vi.fn(),
    overdue: vi.fn(),
  },
}))

import { useBoardStore } from '../store/boardStore'
import { useAuthStore } from '../store/authStore'
import { supabase } from '../lib/supabase'
import { showToast } from '../utils/toast'

describe('boardStore error paths', () => {
  beforeEach(() => {
    useBoardStore.setState({
      boards: {},
      columns: {},
      cards: {},
      activeBoardId: null,
      loading: false,
      _isDragging: false,
      comments: {},
      subscriptions: [],
    })
    useAuthStore.setState({ user: { id: 'u1' }, session: null, profile: null })
    vi.clearAllMocks()
    localStorage.clear()
  })

  test('addBoard returns null and shows an error toast when the insert fails', async () => {
    const failingBuilder = supabase._createQueryBuilder({
      data: null,
      error: { message: 'insert failed' },
    })
    supabase.from.mockReturnValue(failingBuilder)

    const result = await useBoardStore.getState().addBoard('New Board', null, null)

    expect(result).toBeNull()
    expect(showToast.error).toHaveBeenCalledWith('Failed to create board')
    // No board should have been added to local state
    expect(Object.keys(useBoardStore.getState().boards)).toHaveLength(0)
  })

  test('persistCardPositions shows an error toast and refetches when a write fails', async () => {
    useBoardStore.setState({
      cards: {
        c1: { id: 'c1', board_id: 'b1', column_id: 'col1', position: 0, completed: false },
      },
      activeBoardId: 'b1',
    })

    const failingBuilder = supabase._createQueryBuilder({
      data: null,
      error: { message: 'update failed' },
    })
    supabase.from.mockReturnValue(failingBuilder)

    await useBoardStore.getState().persistCardPositions(['c1'], { movedCrossColumn: false })

    expect(showToast.error).toHaveBeenCalledWith('Some card moves failed to save — resyncing')
    // A failed write must still trigger the resync refetch even though the
    // move wasn't cross-column — this is the widened condition from Step 4.
    expect(failingBuilder.select).toHaveBeenCalledWith('*')
  })
  test('setBoardProject moves the board optimistically, then rolls back on error', async () => {
    useBoardStore.setState({ boards: { b1: { id: 'b1', name: 'B', project_id: null } } })
    const failing = supabase._createQueryBuilder({ data: null, error: { message: 'denied' } })
    supabase.from.mockReturnValue(failing)

    const p = useBoardStore.getState().setBoardProject('b1', 'p1')
    expect(useBoardStore.getState().boards.b1.project_id).toBe('p1')
    await p

    expect(failing.update).toHaveBeenCalledWith({ project_id: 'p1' })
    expect(useBoardStore.getState().boards.b1.project_id).toBeNull()
    expect(showToast.error).toHaveBeenCalledWith('Failed to move board')
  })

  test('setBoardProject keeps the move when the write succeeds', async () => {
    useBoardStore.setState({ boards: { b1: { id: 'b1', name: 'B', project_id: 'p1' } } })
    supabase.from.mockReturnValue(supabase._createQueryBuilder({ data: null, error: null }))
    await useBoardStore.getState().setBoardProject('b1', null)
    expect(useBoardStore.getState().boards.b1.project_id).toBeNull()
    expect(showToast.error).not.toHaveBeenCalled()
  })

  test('setBoardInstructions updates optimistically, then rolls back on error', async () => {
    useBoardStore.setState({ boards: { b1: { id: 'b1', name: 'B', instructions: '' } } })
    const failing = supabase._createQueryBuilder({ data: null, error: { message: 'denied' } })
    supabase.from.mockReturnValue(failing)

    const p = useBoardStore.getState().setBoardInstructions('b1', 'Be terse')
    expect(useBoardStore.getState().boards.b1.instructions).toBe('Be terse')
    await p

    expect(failing.update).toHaveBeenCalledWith({ instructions: 'Be terse' })
    expect(useBoardStore.getState().boards.b1.instructions).toBe('')
    expect(showToast.error).toHaveBeenCalledWith('Failed to save instructions')
  })

  test('setBoardInstructions returns true on success and false on failure', async () => {
    useBoardStore.setState({ boards: { b1: { id: 'b1', name: 'B', instructions: '' } } })
    supabase.from.mockReturnValue(supabase._createQueryBuilder({ data: null, error: null }))
    expect(await useBoardStore.getState().setBoardInstructions('b1', 'x')).toBe(true)
    supabase.from.mockReturnValue(supabase._createQueryBuilder({ data: null, error: { message: 'denied' } }))
    expect(await useBoardStore.getState().setBoardInstructions('b1', 'y')).toBe(false)
    expect(await useBoardStore.getState().setBoardInstructions('nope', 'y')).toBe(false)
  })

  test('addBoard writes the trailing { projectId } option as project_id', async () => {
    const builder = supabase._createQueryBuilder({ data: null, error: { message: 'stop here' } })
    supabase.from.mockReturnValue(builder)
    await useBoardStore.getState().addBoard('In project', null, null, null, { projectId: 'p1' })
    expect(builder.insert).toHaveBeenCalledWith(expect.objectContaining({ project_id: 'p1' }))
  })
})
