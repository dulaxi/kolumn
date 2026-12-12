import { describe, test, expect, vi, beforeEach } from 'vitest'

let result
vi.mock('../lib/supabase', () => {
  const b = { update: vi.fn(() => b), eq: vi.fn(async () => result) }
  return { supabase: { from: vi.fn(() => b), auth: { onAuthStateChange: vi.fn() } } }
})
vi.mock('../utils/toast', () => ({ showToast: { error: vi.fn() } }))
vi.mock('../lib/observability', () => ({
  identifyUser: vi.fn(), resetUser: vi.fn(), capture: vi.fn(), setUser: vi.fn(),
}))

import { useAuthStore } from '../store/authStore'
import { showToast } from '../utils/toast'

beforeEach(() => {
  result = { error: null }
  useAuthStore.setState({ user: { id: 'u1' }, profile: { id: 'u1', project_instructions: 'old' } })
})

describe('setProjectInstructions', () => {
  test('updates the local profile', async () => {
    const res = await useAuthStore.getState().setProjectInstructions('new')
    expect(res.ok).toBe(true)
    expect(useAuthStore.getState().profile.project_instructions).toBe('new')
  })
  test('rolls back with a toast on error', async () => {
    result = { error: { message: 'nope' } }
    const res = await useAuthStore.getState().setProjectInstructions('new')
    expect(res.ok).toBe(false)
    expect(useAuthStore.getState().profile.project_instructions).toBe('old')
    expect(showToast.error).toHaveBeenCalled()
  })
})
