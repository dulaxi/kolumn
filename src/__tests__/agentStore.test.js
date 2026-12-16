import { describe, test, expect, vi, beforeEach } from 'vitest'

vi.mock('../lib/supabase', () => {
  const { createMockSupabase } = require('./mocks/supabase')
  return { supabase: createMockSupabase() }
})
vi.mock('../utils/logger', () => ({ logError: vi.fn(), logInfo: vi.fn() }))
vi.mock('../utils/toast', () => ({
  showToast: { error: vi.fn(), warn: vi.fn(), success: vi.fn(), info: vi.fn() },
}))
vi.mock('../lib/agentKeys', () => ({
  generateAgentKey: vi.fn().mockResolvedValue({ key: 'kol_SECRETKEY', prefix: 'kol_SECRETK', hash: 'hash123' }),
}))

import { useAgentStore } from '../store/agentStore'
import { useAuthStore } from '../store/authStore'
import { useBoardStore } from '../store/boardStore'
import { supabase } from '../lib/supabase'
import { showToast } from '../utils/toast'
import { emitStoreEvent } from '../store/storeEvents'

const NOW = Date.parse('2026-12-15T12:00:00Z')
const ago = (h) => new Date(NOW - h * 3600000).toISOString()

beforeEach(() => {
  vi.clearAllMocks()
  useAuthStore.setState({ user: { id: 'u1' }, session: null, profile: null })
  useAgentStore.setState({ sessions: {}, keys: {}, loaded: false })
})

describe('createKey', () => {
  test('inserts name, prefix and hash, never the key, and returns the key once', async () => {
    const qb = supabase._createQueryBuilder({
      data: { id: 'k1', name: 'Laptop', prefix: 'kol_SECRETK', created_at: 'now', last_used_at: null, revoked_at: null },
      error: null,
    })
    supabase.from.mockReturnValue(qb)
    const key = await useAgentStore.getState().createKey('Laptop')
    expect(key).toBe('kol_SECRETKEY')
    expect(supabase.from).toHaveBeenCalledWith('agent_keys')
    const row = qb.insert.mock.calls[0][0]
    expect(row).toMatchObject({ name: 'Laptop', prefix: 'kol_SECRETK', secret_hash: 'hash123' })
    expect(JSON.stringify(row)).not.toContain('SECRETKEY')
    expect(useAgentStore.getState().keys.k1.name).toBe('Laptop')
    expect(JSON.stringify(useAgentStore.getState())).not.toContain('SECRETKEY')
  })

  test('returns null with a toast when the insert fails', async () => {
    supabase.from.mockReturnValue(supabase._createQueryBuilder({ data: null, error: { message: 'x' } }))
    expect(await useAgentStore.getState().createKey('Laptop')).toBeNull()
    expect(showToast.error).toHaveBeenCalled()
  })
})

describe('revokeKey', () => {
  test('rolls back on error', async () => {
    useAgentStore.setState({ keys: { k1: { id: 'k1', revoked_at: null } } })
    supabase.from.mockReturnValue(supabase._createQueryBuilder({ data: null, error: { message: 'x' } }))
    await useAgentStore.getState().revokeKey('k1')
    expect(useAgentStore.getState().keys.k1.revoked_at).toBeNull()
    expect(showToast.error).toHaveBeenCalled()
  })
  test('marks it revoked', async () => {
    useAgentStore.setState({ keys: { k1: { id: 'k1', revoked_at: null } } })
    supabase.from.mockReturnValue(supabase._createQueryBuilder({ data: null, error: null }))
    await useAgentStore.getState().revokeKey('k1')
    expect(useAgentStore.getState().keys.k1.revoked_at).toBeTruthy()
  })
})

describe('markStopped', () => {
  test('stops optimistically and persists', async () => {
    useAgentStore.setState({ sessions: { s1: { id: 's1', status: 'working', ended_at: null } } })
    const qb = supabase._createQueryBuilder({ data: null, error: null })
    supabase.from.mockReturnValue(qb)
    await useAgentStore.getState().markStopped('s1')
    expect(useAgentStore.getState().sessions.s1.status).toBe('stopped')
    expect(qb.update.mock.calls[0][0]).toMatchObject({ status: 'stopped' })
  })
  test('rolls back on error', async () => {
    useAgentStore.setState({ sessions: { s1: { id: 's1', status: 'working', ended_at: null } } })
    supabase.from.mockReturnValue(supabase._createQueryBuilder({ data: null, error: { message: 'x' } }))
    await useAgentStore.getState().markStopped('s1')
    expect(useAgentStore.getState().sessions.s1.status).toBe('working')
    expect(useAgentStore.getState().sessions.s1.ended_at).toBeNull()
    expect(showToast.error).toHaveBeenCalled()
  })
})

describe('stopStale', () => {
  test('stops only working sessions older than 24 hours', async () => {
    useAgentStore.setState({
      sessions: {
        old: { id: 'old', status: 'working', updated_at: ago(25) },
        fresh: { id: 'fresh', status: 'working', updated_at: ago(23) },
        doneOld: { id: 'doneOld', status: 'done', updated_at: ago(48) },
      },
    })
    const qb = supabase._createQueryBuilder({ data: null, error: null })
    supabase.from.mockReturnValue(qb)
    await useAgentStore.getState().stopStale(NOW)
    const { sessions } = useAgentStore.getState()
    expect(sessions.old.status).toBe('stopped')
    expect(sessions.fresh.status).toBe('working')
    expect(sessions.doneOld.status).toBe('done')
    expect(qb.in).toHaveBeenCalledWith('id', ['old'])
  })
  test('does not touch the DB when nothing is stale', async () => {
    useAgentStore.setState({ sessions: { a: { id: 'a', status: 'working', updated_at: ago(1) } } })
    await useAgentStore.getState().stopStale(NOW)
    expect(supabase.from).not.toHaveBeenCalled()
  })
})

describe('dismissNeedsYou', () => {
  test('clears agent_needs_you through boardStore.updateCard', async () => {
    const updateCard = vi.fn()
    useBoardStore.setState({ updateCard })
    await useAgentStore.getState().dismissNeedsYou('c1')
    expect(updateCard).toHaveBeenCalledWith('c1', { agent_needs_you: null })
  })
})

describe('subscribe', () => {
  test('applies realtime inserts, updates and deletes, and unsubscribes', () => {
    let handler
    const channel = { on: vi.fn((_t, _f, cb) => { handler = cb; return channel }), subscribe: vi.fn(() => channel) }
    supabase.channel.mockReturnValue(channel)
    const off = useAgentStore.getState().subscribe()
    expect(channel.on.mock.calls[0][1]).toMatchObject({ table: 'agent_sessions', filter: 'user_id=eq.u1' })
    handler({ eventType: 'INSERT', new: { id: 's1', status: 'working' } })
    expect(useAgentStore.getState().sessions.s1.status).toBe('working')
    handler({ eventType: 'UPDATE', new: { id: 's1', status: 'done' } })
    expect(useAgentStore.getState().sessions.s1.status).toBe('done')
    handler({ eventType: 'DELETE', old: { id: 's1' } })
    expect(useAgentStore.getState().sessions.s1).toBeUndefined()
    off()
    expect(supabase.removeChannel).toHaveBeenCalledWith(channel)
  })
})

describe('reset', () => {
  test('session:reset empties the store', () => {
    useAgentStore.setState({ sessions: { s1: { id: 's1' } }, keys: { k: { id: 'k' } }, loaded: true })
    emitStoreEvent('session:reset')
    const s = useAgentStore.getState()
    expect(s.sessions).toEqual({})
    expect(s.keys).toEqual({})
    expect(s.loaded).toBe(false)
  })
})
