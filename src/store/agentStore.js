import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { generateAgentKey } from '../lib/agentKeys'
import { guardRealtimeSetup } from '../lib/realtimeGuard'
import { logError } from '../utils/logger'
import { showToast } from '../utils/toast'
import { useAuthStore } from './authStore'
import { useBoardStore } from './boardStore'
import { logActivity } from './boardStore/helpers'
import { sessionState, lastAlive } from './agentSessions'
import { onStoreEvent } from './storeEvents'
import { SESSION_PAGE_SIZE } from '../constants/activity'

// Agent sessions (written by the mcp edge function, read here) and the
// personal keys that let an agent connect. Rows keep the DB's snake_case
// names. Mutations are optimistic and roll back with a toast on failure.
// No local persistence: the server is the truth.

const STALE_MS = 24 * 60 * 60 * 1000
const STALE_STATUSES = ['working', 'paused', 'error']
// Never fetch secret_hash.
const KEY_COLUMNS = 'id, name, prefix, created_at, last_used_at, revoked_at'

const byId = (rows) => Object.fromEntries((rows || []).map((r) => [r.id, r]))

// The ids of the boards a session keeps (archived boards live apart in the
// board store, so they are not here).
// Each session-activity subscription gets its own topic: realtime-js hands
// back an existing same-topic channel until the server acks its leave, so a
// quick close/reopen (or StrictMode's double mount) would reuse a dying one.
let sessionTopicSeq = 0

// Newest first, one row per id (the first seen wins).
const mergeActivity = (...lists) => {
  const seen = new Set()
  return lists.flat()
    .filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)))
    .sort((a, b) => (a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0))
}

const sessionBoardIds = (sessionId) =>
  Object.values(useBoardStore.getState().boards || {})
    .filter((b) => b.agent_session_id === sessionId)
    .map((b) => b.id)

// Realtime bookkeeping for the one live sessions channel (wired once in
// useAppData), as notificationStore's: a dropped channel re-subscribes after a
// pause and refetches what it missed; teardown cancels a pending reconnect.
const RECONNECT_MS = 3000
let reconnectTimer = null
let liveUserId = null
let activeChannel = null

export const useAgentStore = create((set, get) => {
  // Patch one session optimistically, write through, restore on failure.
  async function patchSession(id, patch, failMessage) {
    const prev = get().sessions[id]
    if (!prev) return false
    set((s) => ({ sessions: { ...s.sessions, [id]: { ...prev, ...patch } } }))
    const { error } = await supabase.from('agent_sessions').update(patch).eq('id', id)
    if (!error) return true
    logError('Failed to update agent session:', error)
    set((s) => {
      const cur = s.sessions[id]
      if (!cur) return s
      const restored = { ...cur }
      for (const k in patch) if (cur[k] === patch[k]) restored[k] = prev[k]
      return { sessions: { ...s.sessions, [id]: restored } }
    })
    showToast.error(failMessage)
    return false
  }

  function scheduleReconnect() {
    if (reconnectTimer) return
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null
      if (!liveUserId) return
      openChannel(liveUserId)
      get().fetchSessions()
    }, RECONNECT_MS)
  }

  function openChannel(userId) {
    if (activeChannel) supabase.removeChannel(activeChannel)
    activeChannel = guardRealtimeSetup('agent sessions', () => supabase
      .channel(`agent-sessions:${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'agent_sessions', filter: `user_id=eq.${userId}` },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            set((s) => {
              const { [payload.old.id]: _gone, ...rest } = s.sessions
              return { sessions: rest }
            })
            return
          }
          const row = payload.new
          set((s) => ({ sessions: { ...s.sessions, [row.id]: row } }))
        },
      )
      .subscribe((status, err) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          logError('Realtime agent sessions subscription error:', err)
          scheduleReconnect()
        }
      }), null)
  }

  return {
    sessions: {},
    keys: {},
    loaded: false,
    // The last sessions load failed (the Agents page says so, with Try again,
    // rather than showing the setup to someone who has agents).
    sessionsError: false,
    // sessionId → card_activity rows across the session's boards, newest first.
    sessionActivity: {},

    fetchSessions: async () => {
      const { data, error } = await supabase
        .from('agent_sessions')
        .select('*')
        .order('updated_at', { ascending: false })
      if (error) {
        logError('Failed to load agent sessions:', error)
        set({ loaded: true, sessionsError: true })
        return
      }
      set({ sessions: byId(data), loaded: true, sessionsError: false })
    },

    // Resolves true once loaded, false if the load failed.
    fetchKeys: async () => {
      const { data, error } = await supabase
        .from('agent_keys')
        .select(KEY_COLUMNS)
        .order('created_at', { ascending: false })
      if (error) {
        logError('Failed to load agent keys:', error)
        return false
      }
      set({ keys: byId(data) })
      return true
    },

    // Live changes to the signed-in user's sessions. Returns the teardown.
    subscribe: () => {
      const userId = useAuthStore.getState().user?.id
      if (!userId) return () => {}
      liveUserId = userId
      openChannel(userId)
      return () => {
        if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null }
        liveUserId = null
        if (activeChannel) { supabase.removeChannel(activeChannel); activeChannel = null }
      }
    },

    // Resolves to the full key — shown once, never stored — or null.
    createKey: async (name) => {
      const userId = useAuthStore.getState().user?.id
      const clean = String(name ?? '').trim().slice(0, 60)
      if (!userId || !clean) return null
      const { key, prefix, hash } = await generateAgentKey()
      const { data, error } = await supabase
        .from('agent_keys')
        .insert({ user_id: userId, name: clean, prefix, secret_hash: hash })
        .select(KEY_COLUMNS)
        .single()
      if (error || !data) {
        logError('Failed to create agent key:', error)
        showToast.error('Could not create the key')
        return null
      }
      set((s) => ({ keys: { ...s.keys, [data.id]: data } }))
      return key
    },

    revokeKey: async (id) => {
      const prev = get().keys[id]
      if (!prev) return
      const revoked_at = new Date().toISOString()
      set((s) => ({ keys: { ...s.keys, [id]: { ...prev, revoked_at } } }))
      const { error } = await supabase.from('agent_keys').update({ revoked_at }).eq('id', id)
      if (!error) return
      logError('Failed to revoke agent key:', error)
      set((s) => (s.keys[id] ? { keys: { ...s.keys, [id]: { ...s.keys[id], revoked_at: prev.revoked_at } } } : s))
      showToast.error('Could not revoke the key')
    },

    markStopped: (id) => patchSession(
      id,
      { status: 'stopped', ended_at: new Date().toISOString() },
      'Could not stop the session',
    ),

    // An agent that died without saying so: a session that has read as quiet
    // (working, paused past its window, nothing asked of the person) with no write for 24 hours is
    // stopped. One waiting on the person, or with a failed card, keeps calling
    // them. The write is fenced so an agent call or a question since the
    // snapshot wins.
    stopStale: async (now = Date.now()) => {
      const ids = Object.values(get().sessions)
        .filter((s) => STALE_STATUSES.includes(s.status) && !s.failed_count && ['quiet', 'error'].includes(sessionState(s, now)) && now - lastAlive(s) > STALE_MS)
        .map((s) => s.id)
      if (!ids.length) return
      const prev = Object.fromEntries(ids.map((id) => [id, get().sessions[id]]))
      const ended_at = new Date(now).toISOString()
      set((s) => {
        const sessions = { ...s.sessions }
        for (const id of ids) sessions[id] = { ...sessions[id], status: 'stopped', ended_at }
        return { sessions }
      })
      const { error } = await supabase
        .from('agent_sessions')
        .update({ status: 'stopped', ended_at })
        .in('id', ids)
        .in('status', STALE_STATUSES)
        .lt('updated_at', new Date(now - STALE_MS).toISOString())
        .is('waiting_for', null)
        .eq('needs_you_count', 0)
        .eq('failed_count', 0)
      if (!error) return
      logError('Failed to stop stale agent sessions:', error)
      set((s) => {
        const sessions = { ...s.sessions }
        for (const id of ids) if (sessions[id]?.ended_at === ended_at) sessions[id] = prev[id]
        return { sessions }
      })
    },

    // The X on an agent card: clears the question/review flag and the failure
    // together and leaves a `dismissed` row in the card's activity. The DB
    // trigger recounts the session's needs_you / failed counts; boardStore
    // .updateCard does the optimistic write, rollback and toast.
    dismissNeedsYou: (cardId) => {
      const card = useBoardStore.getState().cards[cardId]
      const failed = card?.agent_failed
      const flagged = card?.agent_needs_you
      useBoardStore.getState().updateCard(cardId, {
        agent_needs_you: null,
        agent_needs_you_kind: 'question',
        agent_failed: null,
      })
      if (!failed && !flagged) return
      if (failed) logActivity(cardId, 'dismissed', failed, { kind: 'failed' })
      else logActivity(cardId, 'dismissed', flagged, { kind: card.agent_needs_you_kind === 'review' ? 'review' : 'question' })
    },

    // The session panel's timeline: card_activity on the session's boards,
    // newest first, SESSION_PAGE_SIZE at a time. A fresh fetch starts the
    // list over — rows held from an earlier open are dropped, so a gap of
    // more than a page can't hide between them and the newest — keeping only
    // rows that streamed in while it was in flight; { before } pages older
    // rows onto it. Returns the number fetched
    // (< SESSION_PAGE_SIZE = the end of the history), or null when the read
    // failed.
    fetchSessionActivity: async (sessionId, { before } = {}) => {
      const boardIds = sessionBoardIds(sessionId)
      if (!boardIds.length) return 0
      const heldBefore = before ? null : new Set((get().sessionActivity[sessionId] || []).map((r) => r.id))
      try {
        let q = supabase
          .from('card_activity')
          .select('*')
          .in('board_id', boardIds)
          .order('created_at', { ascending: false })
          .limit(SESSION_PAGE_SIZE)
        if (before) q = q.lt('created_at', before)
        const { data, error } = await q
        if (error) { logError('fetchSessionActivity failed:', error); return null }
        const rows = data || []
        set((s) => ({
          sessionActivity: {
            ...s.sessionActivity,
            [sessionId]: mergeActivity(
              rows,
              (s.sessionActivity[sessionId] || []).filter((r) => !heldBefore?.has(r.id)),
            ),
          },
        }))
        return rows.length
      } catch (err) {
        logError('fetchSessionActivity failed:', err)
        return null
      }
    },

    // New card_activity rows on the session's boards while its panel is open.
    // One channel, one INSERT filter per board. Returns the teardown.
    subscribeSessionActivity: (sessionId) => {
      const boardIds = sessionBoardIds(sessionId)
      if (!boardIds.length) return () => {}
      const add = (row) => {
        if (!row?.id) return
        set((s) => {
          const prev = s.sessionActivity[sessionId] || []
          if (prev.some((r) => r.id === row.id)) return s
          return { sessionActivity: { ...s.sessionActivity, [sessionId]: [row, ...prev] } }
        })
      }
      const channel = guardRealtimeSetup('session activity', () => {
        let ch = supabase.channel(`session-activity:${sessionId}:${++sessionTopicSeq}`)
        for (const id of boardIds) {
          ch = ch.on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'card_activity', filter: `board_id=eq.${id}` },
            (payload) => add(payload.new),
          )
        }
        return ch.subscribe((status, err) => {
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            logError('Realtime session activity subscription error:', err)
          }
        })
      }, null)
      return () => { if (channel) supabase.removeChannel(channel) }
    },

    reset: () => set({ sessions: {}, keys: {}, loaded: false, sessionsError: false, sessionActivity: {} }),
  }
})

onStoreEvent('session:reset', () => useAgentStore.getState().reset())
