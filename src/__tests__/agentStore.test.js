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

vi.mock('../store/boardStore/helpers', async (orig) => ({ ...(await orig()), logActivity: vi.fn() }))

import { logActivity } from '../store/boardStore/helpers'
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
  test('never stops a session that is waiting on the person', async () => {
    useAgentStore.setState({
      sessions: {
        asked: { id: 'asked', status: 'working', updated_at: ago(30), waiting_for: 'Which colour?', needs_you_count: 0 },
        flagged: { id: 'flagged', status: 'working', updated_at: ago(30), waiting_for: null, needs_you_count: 2 },
        quiet: { id: 'quiet', status: 'working', updated_at: ago(30), waiting_for: null, needs_you_count: 0 },
      },
    })
    const qb = supabase._createQueryBuilder({ data: null, error: null })
    supabase.from.mockReturnValue(qb)
    await useAgentStore.getState().stopStale(NOW)
    const { sessions } = useAgentStore.getState()
    expect(sessions.asked.status).toBe('working')
    expect(sessions.flagged.status).toBe('working')
    expect(sessions.quiet.status).toBe('stopped')
    expect(qb.in).toHaveBeenCalledWith('id', ['quiet'])
  })
  test('the server write is fenced: still working, still stale, not waiting', async () => {
    useAgentStore.setState({ sessions: { old: { id: 'old', status: 'working', updated_at: ago(25) } } })
    const qb = supabase._createQueryBuilder({ data: null, error: null })
    supabase.from.mockReturnValue(qb)
    await useAgentStore.getState().stopStale(NOW)
    expect(qb.in).toHaveBeenCalledWith('status', ['working', 'paused', 'error'])
    expect(qb.lt).toHaveBeenCalledWith('updated_at', ago(24))
    expect(qb.is).toHaveBeenCalledWith('waiting_for', null)
    expect(qb.eq).toHaveBeenCalledWith('needs_you_count', 0)
    expect(qb.eq).toHaveBeenCalledWith('failed_count', 0)
  })
  test('never stops a session with a failed card: it still calls you', async () => {
    useAgentStore.setState({
      sessions: {
        failed: { id: 'failed', status: 'working', updated_at: ago(30), waiting_for: null, needs_you_count: 0, failed_count: 1 },
        quiet: { id: 'quiet', status: 'working', updated_at: ago(30), waiting_for: null, needs_you_count: 0, failed_count: 0 },
      },
    })
    const qb = supabase._createQueryBuilder({ data: null, error: null })
    supabase.from.mockReturnValue(qb)
    await useAgentStore.getState().stopStale(NOW)
    const { sessions } = useAgentStore.getState()
    expect(sessions.failed.status).toBe('working')
    expect(sessions.quiet.status).toBe('stopped')
    expect(qb.in).toHaveBeenCalledWith('id', ['quiet'])
  })
  test('a paused session is judged from resumes_at, not updated_at', async () => {
    useAgentStore.setState({
      sessions: {
        waiting: { id: 'waiting', status: 'paused', updated_at: ago(30), resumes_at: ago(-2) },
        gone: { id: 'gone', status: 'paused', updated_at: ago(30), resumes_at: ago(25) },
      },
    })
    const qb = supabase._createQueryBuilder({ data: null, error: null })
    supabase.from.mockReturnValue(qb)
    await useAgentStore.getState().stopStale(NOW)
    const { sessions } = useAgentStore.getState()
    expect(sessions.waiting.status).toBe('paused')
    expect(sessions.gone.status).toBe('stopped')
  })
  test('an errored session is stopped by the same 24 h rule', async () => {
    useAgentStore.setState({
      sessions: {
        oldErr: { id: 'oldErr', status: 'error', updated_at: ago(25) },
        freshErr: { id: 'freshErr', status: 'error', updated_at: ago(2) },
      },
    })
    const qb = supabase._createQueryBuilder({ data: null, error: null })
    supabase.from.mockReturnValue(qb)
    await useAgentStore.getState().stopStale(NOW)
    const { sessions } = useAgentStore.getState()
    expect(sessions.oldErr.status).toBe('stopped')
    expect(sessions.freshErr.status).toBe('error')
    expect(qb.in).toHaveBeenCalledWith('id', ['oldErr'])
  })
  test('does not touch the DB when nothing is stale', async () => {
    useAgentStore.setState({ sessions: { a: { id: 'a', status: 'working', updated_at: ago(1) } } })
    await useAgentStore.getState().stopStale(NOW)
    expect(supabase.from).not.toHaveBeenCalled()
  })
})

describe('dismissNeedsYou', () => {
  const CLEARED = { agent_needs_you: null, agent_needs_you_kind: 'question', agent_failed: null }
  const setup = (card) => {
    const updateCard = vi.fn()
    useBoardStore.setState({ updateCard, cards: { c1: { id: 'c1', board_id: 'b1', ...card } } })
    return updateCard
  }

  test('clears the flag, review kind and failure, and logs the failed text', async () => {
    const updateCard = setup({ agent_failed: 'build failed' })
    await useAgentStore.getState().dismissNeedsYou('c1')
    expect(updateCard).toHaveBeenCalledWith('c1', CLEARED)
    expect(logActivity).toHaveBeenCalledWith('c1', 'dismissed', 'build failed', { kind: 'failed' })
  })

  test('logs a question or a review by its kind', async () => {
    setup({ agent_needs_you: 'which db?', agent_needs_you_kind: 'question' })
    await useAgentStore.getState().dismissNeedsYou('c1')
    expect(logActivity).toHaveBeenLastCalledWith('c1', 'dismissed', 'which db?', { kind: 'question' })
    setup({ agent_needs_you: 'look at this', agent_needs_you_kind: 'review' })
    await useAgentStore.getState().dismissNeedsYou('c1')
    expect(logActivity).toHaveBeenLastCalledWith('c1', 'dismissed', 'look at this', { kind: 'review' })
  })

  test('logs nothing when the card has nothing to dismiss', async () => {
    setup({})
    await useAgentStore.getState().dismissNeedsYou('c1')
    expect(logActivity).not.toHaveBeenCalled()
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

describe('subscribe reconnect', () => {
  test('a dropped channel re-subscribes after a pause and refetches sessions', async () => {
    vi.useFakeTimers()
    try {
      const make = () => {
        const ch = { on: vi.fn(() => ch), subscribe: vi.fn(() => ch) }
        return ch
      }
      const first = make()
      const second = make()
      supabase.channel.mockReturnValueOnce(first).mockReturnValueOnce(second)
      const qb = supabase._createQueryBuilder({ data: [{ id: 's9', status: 'done', updated_at: ago(1) }], error: null })
      supabase.from.mockReturnValue(qb)
      const off = useAgentStore.getState().subscribe()
      const onStatus = first.subscribe.mock.calls[0][0]
      onStatus('CHANNEL_ERROR', new Error('drop'))
      onStatus('TIMED_OUT') // a second report in the pause doesn't double up
      expect(supabase.channel).toHaveBeenCalledTimes(1)
      await vi.advanceTimersByTimeAsync(3000)
      expect(supabase.removeChannel).toHaveBeenCalledWith(first)
      expect(supabase.channel).toHaveBeenCalledTimes(2)
      expect(supabase.from).toHaveBeenCalledWith('agent_sessions')
      expect(useAgentStore.getState().sessions.s9.status).toBe('done')
      off()
      expect(supabase.removeChannel).toHaveBeenCalledWith(second)
    } finally {
      vi.useRealTimers()
    }
  })
  test('no reconnect after teardown', async () => {
    vi.useFakeTimers()
    try {
      const ch = { on: vi.fn(() => ch), subscribe: vi.fn(() => ch) }
      supabase.channel.mockReturnValue(ch)
      const off = useAgentStore.getState().subscribe()
      ch.subscribe.mock.calls[0][0]('CHANNEL_ERROR')
      off()
      await vi.advanceTimersByTimeAsync(5000)
      expect(supabase.channel).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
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

describe('fetchSessionActivity', () => {
  beforeEach(() => {
    useAgentStore.setState({ sessionActivity: {} })
    useBoardStore.setState({
      boards: {
        b1: { id: 'b1', agent_session_id: 's1' },
        b2: { id: 'b2', agent_session_id: 's1' },
        b3: { id: 'b3', agent_session_id: 'other' },
      },
    })
  })

  test('reads card_activity for the session\'s boards, newest first, 50 a page', async () => {
    const qb = supabase._createQueryBuilder({ data: [{ id: 'a1', created_at: ago(1) }], error: null })
    supabase.from.mockReturnValue(qb)
    const n = await useAgentStore.getState().fetchSessionActivity('s1')
    expect(n).toBe(1)
    expect(supabase.from).toHaveBeenCalledWith('card_activity')
    expect(qb.in).toHaveBeenCalledWith('board_id', ['b1', 'b2'])
    expect(qb.order).toHaveBeenCalledWith('created_at', { ascending: false })
    expect(qb.limit).toHaveBeenCalledWith(50)
    expect(qb.lt).not.toHaveBeenCalled()
    expect(useAgentStore.getState().sessionActivity.s1).toEqual([{ id: 'a1', created_at: ago(1) }])
  })

  test('{ before } pages older rows and appends them', async () => {
    useAgentStore.setState({ sessionActivity: { s1: [{ id: 'a1', created_at: ago(1) }] } })
    const qb = supabase._createQueryBuilder({ data: [{ id: 'a0', created_at: ago(2) }], error: null })
    supabase.from.mockReturnValue(qb)
    await useAgentStore.getState().fetchSessionActivity('s1', { before: ago(1) })
    expect(qb.lt).toHaveBeenCalledWith('created_at', ago(1))
    expect(useAgentStore.getState().sessionActivity.s1.map((r) => r.id)).toEqual(['a1', 'a0'])
  })

  test('a session with no boards reads nothing', async () => {
    expect(await useAgentStore.getState().fetchSessionActivity('none')).toBe(0)
    expect(supabase.from).not.toHaveBeenCalled()
  })

  test('a fresh fetch keeps a row that streamed in while it was in flight, newest first', async () => {
    supabase.from.mockReturnValue(supabase._createQueryBuilder({
      data: [{ id: 'a2', created_at: ago(2) }, { id: 'a1', created_at: ago(3) }], error: null,
    }))
    const pending = useAgentStore.getState().fetchSessionActivity('s1')
    useAgentStore.setState({ sessionActivity: { s1: [{ id: 'a3', created_at: ago(1) }, { id: 'a2', created_at: ago(2) }] } })
    await pending
    expect(useAgentStore.getState().sessionActivity.s1.map((r) => r.id)).toEqual(['a3', 'a2', 'a1'])
  })

  test('a fresh fetch starts the list over: rows held from before are dropped, so no hidden gap', async () => {
    // Held from an earlier open: an old page that the 50 newest no longer reach.
    useAgentStore.setState({ sessionActivity: { s1: [{ id: 'old2', created_at: ago(40) }, { id: 'old1', created_at: ago(41) }] } })
    supabase.from.mockReturnValue(supabase._createQueryBuilder({
      data: [{ id: 'a2', created_at: ago(2) }, { id: 'a1', created_at: ago(3) }], error: null,
    }))
    const pending = useAgentStore.getState().fetchSessionActivity('s1')
    // A row streams in while the fetch is in flight.
    useAgentStore.setState((s) => ({ sessionActivity: { s1: [{ id: 'a3', created_at: ago(1) }, ...s.sessionActivity.s1] } }))
    await pending
    expect(useAgentStore.getState().sessionActivity.s1.map((r) => r.id)).toEqual(['a3', 'a2', 'a1'])
  })

  test('an error leaves the list alone and returns null', async () => {
    useAgentStore.setState({ sessionActivity: { s1: [{ id: 'a1' }] } })
    supabase.from.mockReturnValue(supabase._createQueryBuilder({ data: null, error: { message: 'x' } }))
    expect(await useAgentStore.getState().fetchSessionActivity('s1')).toBeNull()
    expect(useAgentStore.getState().sessionActivity.s1).toEqual([{ id: 'a1' }])
  })
})

describe('subscribeSessionActivity', () => {
  test('each subscription gets its own topic and its cleanup removes its own channel', () => {
    useBoardStore.setState({ boards: { b1: { id: 'b1', agent_session_id: 's1' } } })
    const make = () => { const ch = { on: vi.fn(() => ch), subscribe: vi.fn(() => ch) }; return ch }
    const first = make()
    const second = make()
    supabase.channel.mockReturnValueOnce(first).mockReturnValueOnce(second)
    const offA = useAgentStore.getState().subscribeSessionActivity('s1')
    const offB = useAgentStore.getState().subscribeSessionActivity('s1')
    const [topicA, topicB] = supabase.channel.mock.calls.map((c) => c[0])
    expect(topicA).toMatch(/^session-activity:s1:/)
    expect(topicB).toMatch(/^session-activity:s1:/)
    expect(topicA).not.toBe(topicB)
    offA()
    expect(supabase.removeChannel).toHaveBeenLastCalledWith(first)
    offB()
    expect(supabase.removeChannel).toHaveBeenLastCalledWith(second)
  })

  test('adds inserted rows on the session\'s boards once each, and tears down', () => {
    useAgentStore.setState({ sessionActivity: { s1: [{ id: 'a1' }] } })
    useBoardStore.setState({ boards: { b1: { id: 'b1', agent_session_id: 's1' }, b2: { id: 'b2', agent_session_id: 's1' } } })
    const handlers = []
    const channel = { on: vi.fn((_t, _f, cb) => { handlers.push(cb); return channel }), subscribe: vi.fn(() => channel) }
    supabase.channel.mockReturnValue(channel)
    const off = useAgentStore.getState().subscribeSessionActivity('s1')
    expect(channel.on.mock.calls.map((c) => c[1])).toEqual([
      { event: 'INSERT', schema: 'public', table: 'card_activity', filter: 'board_id=eq.b1' },
      { event: 'INSERT', schema: 'public', table: 'card_activity', filter: 'board_id=eq.b2' },
    ])
    handlers[1]({ new: { id: 'a2' } })
    handlers[1]({ new: { id: 'a2' } })
    expect(useAgentStore.getState().sessionActivity.s1.map((r) => r.id)).toEqual(['a2', 'a1'])
    off()
    expect(supabase.removeChannel).toHaveBeenCalledWith(channel)
  })
})
