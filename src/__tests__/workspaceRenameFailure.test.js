import { describe, it, expect, vi } from 'vitest'

vi.mock('../lib/supabase', () => {
  const { createMockSupabase } = require('./mocks/supabase')
  return { supabase: createMockSupabase() }
})
vi.mock('../utils/logger', () => ({ logError: vi.fn() }))
vi.mock('../utils/toast', () => ({
  showToast: { error: vi.fn(), warn: vi.fn(), success: vi.fn(), info: vi.fn() },
}))

import { useWorkspacesStore } from '../store/workspacesStore'
import { supabase } from '../lib/supabase'
import { showToast } from '../utils/toast'

// Audit DS20: a rename that throws (a dropped connection) tells the user,
// like one the server refuses already did.
describe('renameWorkspace failure', () => {
  it('shows an error toast when the request throws', async () => {
    supabase.from.mockImplementation(() => { throw new Error('Failed to fetch') })
    useWorkspacesStore.setState({ workspaces: { w1: { id: 'w1', name: 'Studio' } } })
    await useWorkspacesStore.getState().renameWorkspace('w1', 'Studio 2')
    expect(showToast.error).toHaveBeenCalledWith('Failed to rename workspace')
    expect(useWorkspacesStore.getState().workspaces.w1.name).toBe('Studio')
  })
})
