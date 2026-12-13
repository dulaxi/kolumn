import { describe, test, expect, vi } from 'vitest'

vi.mock('../lib/supabase', () => {
  const { createMockSupabase } = require('./mocks/supabase')
  return { supabase: createMockSupabase() }
})
vi.mock('../utils/logger', () => ({ logError: vi.fn(), logInfo: vi.fn() }))
vi.mock('../utils/toast', () => ({
  showToast: { error: vi.fn(), warn: vi.fn(), success: vi.fn(), info: vi.fn() },
}))

import { useWorkspacesStore } from '../store/workspacesStore'
import { onStoreEvent } from '../store/storeEvents'

// Audit B30: a deleted workspace's boards (cascade-deleted in the DB) must
// leave boardStore too.
describe('deleteWorkspace', () => {
  test('asks for the board list to reload after the delete', async () => {
    const refetch = vi.fn()
    onStoreEvent('boards:refetch', refetch)
    useWorkspacesStore.setState({ workspaces: { w1: { id: 'w1', name: 'Team' } }, activeWorkspaceId: 'w1' })
    await useWorkspacesStore.getState().deleteWorkspace('w1')
    expect(useWorkspacesStore.getState().workspaces.w1).toBeUndefined()
    expect(refetch).toHaveBeenCalled()
  })
})
