import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { runChatLoop } from '../lib/chatAgentLoop'
import { streamChat } from '../lib/aiClient'
import { logError } from '../utils/logger'
import { useBoardStore } from './boardStore'
import { useAuthStore } from './authStore'
import * as chatSync from '../lib/chatSync'
import { findMentionedCardIds } from '../lib/cardMentions'
import { onStoreEvent } from './storeEvents'

/**
 * Maps a raw stream/HTTP error string to user-facing copy.
 * Raw detail must never reach the UI — it goes to logError instead.
 */
export function friendlyChatError(raw) {
  const s = String(raw)
  if (/daily limit/i.test(s)) return { message: s, isLimit: true }
  if (/overloaded|529|error 5\d\d|claude api error: 5/i.test(s)) {
    return { message: 'Claude is busy right now — give it a moment and try again.', isLimit: false }
  }
  if (/not authenticated|error 401\b|^unauthorized/i.test(s)) {
    return { message: "You're signed out — sign in again to keep chatting.", isLimit: false }
  }
  if (/failed to fetch|networkerror|load failed|no response stream/i.test(s)) {
    return { message: "Couldn't reach the server — check your connection and try again.", isLimit: false }
  }
  return { message: 'Claude hit a snag — try sending that again.', isLimit: false }
}

// Normalizes a model-emitted title: collapse whitespace, strip wrapping
// quotes and trailing punctuation, clamp. Empty result = "unusable".
export function cleanTitle(raw) {
  let t = String(raw || '').replace(/\s+/g, ' ').trim()
  t = t.replace(/^["'“‘]+/, '').replace(/["'”’]+$/, '')
  t = t.replace(/[.…]+$/, '').trim()
  if (t.length > 60) t = [...t].slice(0, 60).join('').trimEnd()
  return t
}

// Guards concurrent generateTitle() calls for the same conversation from
// firing streamChat more than once (e.g. a rapid double sendMessage).
const titlingInFlight = new Set()

// One in-flight stream per conversation; Stop and delete abort through here.
const abortControllers = new Map()

// Per-session sync bookkeeping. syncedIds: conversations known to exist on
// the server (created or upserted this session, or hydrated) — hydrate must
// never flag these localOnly even if a fetch races a fresh upsert.
// loadedThreads: conversations whose messages were fetched this session.
export const _syncedIds = new Set()
const loadedThreads = new Set()

// Fire-and-forget write-through. Local state is authoritative this session;
// chatSync resolves { ok:false } on failure (already logged) — nothing to
// handle here. localOnly (legacy) conversations never sync.
function pushThread(get, conversationId) {
  const conv = get().conversations[conversationId]
  const userId = useAuthStore.getState().user?.id
  if (!conv || conv.localOnly || !userId) return
  _syncedIds.add(conversationId)
  chatSync.upsertThread(userId, conv)
}

function pushMessage(get, conversationId, msg) {
  const conv = get().conversations[conversationId]
  const userId = useAuthStore.getState().user?.id
  if (!conv || conv.localOnly || !userId || !msg) return
  chatSync.upsertMessage(userId, conversationId, msg)
}

// Streaming patches the store on every SSE chunk; without a debounce each
// chunk re-serializes the ENTIRE chat history into localStorage
// synchronously. Trailing 400ms debounce + quota guard + pagehide flush.
const PERSIST_DEBOUNCE_MS = 400
let persistTimer = null
let pendingPersist = null

function flushPersist() {
  if (persistTimer) {
    clearTimeout(persistTimer)
    persistTimer = null
  }
  if (pendingPersist) {
    const { name, value } = pendingPersist
    pendingPersist = null
    try {
      localStorage.setItem(name, value)
    } catch (err) {
      logError('[chatStore] persist failed (quota?):', err)
    }
  }
}

// Discards (rather than commits) a queued debounced write. Used on
// session:reset — a queued write is keyed to the user who's leaving, and
// flushing it after clearStorage() would just re-persist their data.
function cancelPendingPersist() {
  if (persistTimer) {
    clearTimeout(persistTimer)
    persistTimer = null
  }
  pendingPersist = null
}

const debouncedStorage = {
  getItem: (name) => localStorage.getItem(name),
  setItem: (name, value) => {
    pendingPersist = { name, value }
    if (!persistTimer) {
      persistTimer = setTimeout(() => {
        persistTimer = null
        flushPersist()
      }, PERSIST_DEBOUNCE_MS)
    }
  },
  removeItem: (name) => localStorage.removeItem(name),
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushPersist)
}

// The cache is a boot accelerant, not an archive — the server holds full
// history. Trim before writing: 30 most-recent threads and the last 100
// messages per thread. localOnly (legacy) conversations are exempt from
// BOTH caps: the server cannot restore anything of theirs.
const CACHE_THREAD_CAP = 30
const CACHE_MESSAGES_PER_THREAD = 100

function trimForCache(s) {
  const all = Object.values(s.conversations)
  const keep = new Set(
    all
      .filter((c) => !c.localOnly)
      .sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')))
      .slice(0, CACHE_THREAD_CAP)
      .map((c) => c.id),
  )
  for (const c of all) if (c.localOnly) keep.add(c.id)
  const conversations = {}
  const messages = {}
  for (const id of keep) {
    conversations[id] = s.conversations[id]
    const msgs = s.messages[id] || []
    messages[id] = !s.conversations[id]?.localOnly && msgs.length > CACHE_MESSAGES_PER_THREAD
      ? msgs.slice(-CACHE_MESSAGES_PER_THREAD)
      : msgs
  }
  return { conversations, messages }
}

export const useChatStore = create(persist((set, get) => ({
  conversations: {},
  messages: {},
  activeConversationId: null,
  streaming: {},
  tierInfo: null,
  // The server's thread list has been asked for this session (answered or
  // failed): lists show a skeleton, not the empty state, until then.
  threadsLoaded: false,

  // A chat has at most one place: a board or a project (the DB enforces it).
  createConversation: (title = 'New chat', { boardId, projectId } = {}) => {
    if (boardId && projectId) throw new Error('A chat has one place')
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    set((s) => ({
      conversations: {
        ...s.conversations,
        [id]: {
          id, title, created_at: now, updated_at: now,
          ...(boardId ? { boardId } : {}),
          ...(projectId ? { projectId } : {}),
        },
      },
      messages: { ...s.messages, [id]: [] },
      activeConversationId: id,
    }))
    pushThread(get, id)
    return id
  },

  // The board or project was deleted; the DB already nulled the column, so
  // only the local copies change (no write-through).
  clearChatPlace: ({ boardId, projectId } = {}) => {
    if (!boardId && !projectId) return
    set((s) => {
      let changed = false
      const conversations = { ...s.conversations }
      for (const c of Object.values(s.conversations)) {
        if (boardId && c.boardId === boardId) {
          const { boardId: _, ...rest } = c
          conversations[c.id] = rest
          changed = true
        } else if (projectId && c.projectId === projectId) {
          const { projectId: _, ...rest } = c
          conversations[c.id] = rest
          changed = true
        }
      }
      return changed ? { conversations } : s
    })
  },

  addMessage: (conversationId, { role, text, cardIds, mentionedCardIds }) => {
    // Centralized mention stamping: any caller that adds a user message
    // (ChatPage, DashboardPage, ...) gets mentions computed here so no
    // call site can forget it. An explicit mentionedCardIds arg still wins.
    const resolvedMentions = mentionedCardIds !== undefined
      ? mentionedCardIds
      : role === 'user'
        ? findMentionedCardIds(text, useBoardStore.getState().cards)
        : []
    const msg = {
      id: crypto.randomUUID(),
      role,
      text,
      cardIds: cardIds || [],
      mentionedCardIds: resolvedMentions,
      activities: [],
      created_at: new Date().toISOString(),
    }
    set((s) => ({
      messages: {
        ...s.messages,
        [conversationId]: [...(s.messages[conversationId] || []), msg],
      },
      conversations: {
        ...s.conversations,
        [conversationId]: {
          ...s.conversations[conversationId],
          updated_at: msg.created_at,
        },
      },
    }))
    if (role === 'user') {
      pushMessage(get, conversationId, msg)
      pushThread(get, conversationId)
    }
    return msg.id
  },

  generateTitle: async (conversationId) => {
    const conv = get().conversations[conversationId]
    // Manual renames are sticky; AI naming runs once per conversation.
    // Guards + truncation fallback run synchronously (no await above them) —
    // callers and existing tests rely on the fallback landing immediately.
    if (!conv || conv.titleEdited || conv.aiTitled) return
    if (titlingInFlight.has(conversationId)) return
    const msgs = get().messages[conversationId] || []
    const firstUser = msgs.find((m) => m.role === 'user')
    if (!firstUser) return

    const fallback = firstUser.text.length > 39
      ? firstUser.text.slice(0, 39).trimEnd() + '…'
      : firstUser.text
    set((s) => ({
      conversations: {
        ...s.conversations,
        [conversationId]: { ...s.conversations[conversationId], title: fallback },
      },
    }))
    pushThread(get, conversationId)

    const firstAssistant = msgs.find((m) => m.role === 'assistant' && m.text && m.text.trim())
    if (!firstAssistant) return

    let raw = ''
    titlingInFlight.add(conversationId)
    try {
      await streamChat(
        {
          mode: 'title',
          history: [],
          message: `User: ${firstUser.text.slice(0, 500)}\nAssistant: ${firstAssistant.text.slice(0, 500)}`,
        },
        {
          onText: (chunk) => { raw += chunk },
          onToolCall: () => {},
          onTier: () => {},
          onDone: () => {},
          onError: (err) => {
            logError('[chatStore] title error:', err)
            raw = ''
          },
        },
      )

      const title = cleanTitle(raw)
      if (!title) return
      set((s) => {
        const current = s.conversations[conversationId]
        // Deleted, or manually renamed while the call was in flight → discard.
        if (!current || current.titleEdited) return s
        return {
          conversations: {
            ...s.conversations,
            [conversationId]: { ...current, title, aiTitled: true },
          },
        }
      })
      pushThread(get, conversationId)
    } finally {
      titlingInFlight.delete(conversationId)
    }
  },

  getConversationsSorted: () => {
    return Object.values(get().conversations)
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  },

  deleteConversation: (id) => {
    abortControllers.get(id)?.abort()
    const conv = get().conversations[id]
    const userId = useAuthStore.getState().user?.id
    set((s) => {
      const { [id]: _, ...restConvs } = s.conversations
      const { [id]: __, ...restMsgs } = s.messages
      const { [id]: ___, ...restStreaming } = s.streaming
      return {
        conversations: restConvs,
        messages: restMsgs,
        streaming: restStreaming,
        activeConversationId: s.activeConversationId === id ? null : s.activeConversationId,
      }
    })
    if (conv && !conv.localOnly && userId) chatSync.deleteThread(id)
  },

  renameConversation: (id, title) => {
    const trimmed = (title || '').trim()
    if (!trimmed) return
    set((s) => {
      if (!s.conversations[id]) return s
      return {
        conversations: {
          ...s.conversations,
          [id]: { ...s.conversations[id], title: trimmed, titleEdited: true },
        },
      }
    })
    pushThread(get, id)
  },

  toggleStarred: (id) => {
    set((s) => {
      if (!s.conversations[id]) return s
      return {
        conversations: {
          ...s.conversations,
          [id]: { ...s.conversations[id], starred: !s.conversations[id].starred },
        },
      }
    })
    pushThread(get, id)
  },

  // Per-conversation card-rail grouping ('mentioned' | 'board' | 'column' |
  // 'due'). Absent = 'mentioned'. Lives on the conversation so it persists
  // with the rest of the chat state.
  setRailGroupBy: (id, mode) => {
    set((s) => {
      if (!s.conversations[id]) return s
      return {
        conversations: {
          ...s.conversations,
          [id]: { ...s.conversations[id], railGroupBy: mode },
        },
      }
    })
    pushThread(get, id)
  },

  // Reconcile the thread list from the server (once, post-auth). Server rows
  // replace same-id cached conversations; cached conversations the server
  // doesn't know become localOnly (legacy, pre-persistence) and never sync.
  hydrateFromServer: async () => {
    const userId = useAuthStore.getState().user?.id
    if (!userId) return
    const res = await chatSync.fetchThreads()
    if (!res.ok) { set({ threadsLoaded: true }); return }
    for (const t of res.data) _syncedIds.add(t.id)
    set((s) => {
      const merged = {}
      for (const [id, conv] of Object.entries(s.conversations)) {
        merged[id] = conv.localOnly || _syncedIds.has(id)
          ? conv
          : { ...conv, localOnly: true }
      }
      for (const t of res.data) {
        merged[t.id] = t
      }
      return { conversations: merged, threadsLoaded: true }
    })
  },

  // Lazy per-conversation message load: cache paints first, server
  // reconciles once per session. Local messages the server doesn't have
  // (errored replies, in-flight sends) are preserved as a tail.
  ensureMessagesLoaded: async (conversationId) => {
    const conv = get().conversations[conversationId]
    const userId = useAuthStore.getState().user?.id
    if (!conv || conv.localOnly || !userId) return
    if (loadedThreads.has(conversationId)) return
    loadedThreads.add(conversationId)
    const res = await chatSync.fetchMessages(conversationId)
    if (!res.ok) {
      loadedThreads.delete(conversationId)
      return
    }
    set((s) => {
      if (!s.conversations[conversationId]) return s
      const local = s.messages[conversationId] || []
      const serverIds = new Set(res.data.map((m) => m.id))
      const merged = [...res.data, ...local.filter((m) => !serverIds.has(m.id))]
      merged.sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
      return { messages: { ...s.messages, [conversationId]: merged } }
    })
  },

  setActiveConversation: (id) => set({ activeConversationId: id }),
  setStreaming: (conversationId) => set((s) => ({
    streaming: { ...s.streaming, [conversationId]: true },
  })),
  clearStreaming: (conversationId) => set((s) => {
    const { [conversationId]: _, ...rest } = s.streaming
    return { streaming: rest }
  }),

  // Abort the conversation's in-flight stream (no-op when idle). The loop
  // resolves `aborted: true`; sendMessage keeps the partial text and stamps
  // the message `stopped`.
  stopStreaming: (conversationId) => {
    abortControllers.get(conversationId)?.abort()
  },

  sendMessage: async (conversationId, userText) => {
    get().setStreaming(conversationId)

    const controller = new AbortController()
    abortControllers.set(conversationId, controller)

    const allMsgs = (get().messages[conversationId] || []).filter((m) => m.id && m.text)
    const history = allMsgs
      .slice(0, -1)
      .slice(-20)
      .map((m) => ({ role: m.role, content: m.text }))

    const msgId = get().addMessage(conversationId, { role: 'assistant', text: '' })
    let fullText = ''
    const patchMsg = (patch) => set((s) => {
      const msgs = s.messages[conversationId]
      // Conversation deleted mid-stream — drop the patch, don't throw.
      if (!msgs) return s
      return {
        messages: {
          ...s.messages,
          [conversationId]: msgs.map((m) =>
            m.id === msgId ? { ...m, ...(typeof patch === 'function' ? patch(m) : patch) } : m
          ),
        },
      }
    })

    const today = new Intl.DateTimeFormat('en-CA', {
      year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(new Date())

    const { toolCardIds, error, errorCode, aborted } = await runChatLoop(
      { text: userText, history, today },
      {
        onText: (chunk) => {
          fullText += chunk
          patchMsg({ text: fullText })
        },
        onActivity: ({ icon, label }) => {
          patchMsg((m) => ({ activities: [...(m.activities || []), { atChar: fullText.length, icon, label }] }))
        },
        onTier: (info) => set({ tierInfo: info }),
      },
      { signal: controller.signal },
    )
    abortControllers.delete(conversationId)

    const scanned = findMentionedCardIds(fullText, useBoardStore.getState().cards)
    const mentionedCardIds = [...new Set([...(toolCardIds || []), ...scanned])]

    if (aborted) {
      // User-initiated stop: keep everything that streamed, no error state.
      patchMsg({ stopped: true, mentionedCardIds })
      pushMessage(get, conversationId, get().messages[conversationId]?.find((m) => m.id === msgId))
      pushThread(get, conversationId)
      get().clearStreaming(conversationId)
      if (fullText.trim()) get().generateTitle(conversationId).catch(() => {})
      return
    }

    if (error) {
      logError('[chatStore] stream error:', error, errorCode)
      const friendly = errorCode
        ? { message: String(error), isLimit: errorCode === 'rate_limit' }
        : friendlyChatError(error)
      patchMsg({ error: friendly, mentionedCardIds })
      get().clearStreaming(conversationId)
      return
    }

    patchMsg({ mentionedCardIds })
    pushMessage(get, conversationId, get().messages[conversationId]?.find((m) => m.id === msgId))
    pushThread(get, conversationId)
    get().clearStreaming(conversationId)
    get().generateTitle(conversationId).catch(() => {})
  },

  // Re-send the user message that produced an errored assistant reply. The
  // errored message is removed first so the transcript reads as a clean
  // second attempt (sendMessage appends a fresh assistant message).
  retryMessage: (conversationId, messageId) => {
    // Retry must respect the same one-stream-per-conversation rule the
    // composer's busy guard enforces — an old exchange's Retry button is
    // still clickable while a new reply streams.
    if (get().streaming[conversationId]) return Promise.resolve()
    const msgs = get().messages[conversationId] || []
    const idx = msgs.findIndex((m) => m.id === messageId)
    if (idx === -1 || !msgs[idx].error) return Promise.resolve()
    let userText = null
    for (let i = idx - 1; i >= 0; i--) {
      if (msgs[i].role === 'user') {
        userText = msgs[i].text
        break
      }
    }
    if (!userText) return Promise.resolve()
    set((s) => ({
      messages: {
        ...s.messages,
        [conversationId]: s.messages[conversationId].filter((m) => m.id !== messageId),
      },
    }))
    return get().sendMessage(conversationId, userText)
  },
}), {
  name: 'kolumn-chat',
  storage: createJSONStorage(() => debouncedStorage),
  partialize: (s) => trimForCache(s),
}))

// Shared-browser / account-switch rationale: without this, signing out (or
// switching accounts on the same tab) leaves the previous user's threads,
// messages, in-flight streams, and localStorage cache resident — the next
// signed-in user on this device would briefly see (and could overwrite) a
// stranger's chat history. Mirrors the tenant-store reset pattern already
// used by boardStore / noteStore / boardSharingStore / workspacesStore.
// Exported (rather than an inline listener body) so tests can trigger it
// directly without going through the full auth flow.
export function _resetChatState() {
  // 1. A queued debounced write is keyed to the departing user — drop it
  // before it can re-persist their data after clearStorage() below.
  cancelPendingPersist()
  // 2. Any stream still running belongs to the departing user's session.
  for (const controller of abortControllers.values()) controller.abort()
  abortControllers.clear()
  // 3. Module-level session bookkeeping (not part of Zustand state).
  _syncedIds.clear()
  loadedThreads.clear()
  // 4. Store state.
  useChatStore.setState({
    conversations: {},
    messages: {},
    activeConversationId: null,
    streaming: {},
    tierInfo: null,
    threadsLoaded: false,
  })
  // 5. The persisted cache — otherwise a reload before the next user sends
  // a message would rehydrate this user's threads from localStorage.
  useChatStore.persist.clearStorage()
}

onStoreEvent('session:reset', _resetChatState)
onStoreEvent('board:deleted', (p) => useChatStore.getState().clearChatPlace({ boardId: p?.boardId }))
onStoreEvent('project:deleted', (p) => useChatStore.getState().clearChatPlace({ projectId: p?.projectId }))
