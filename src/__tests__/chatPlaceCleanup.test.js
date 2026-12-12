import { describe, test, expect, vi, beforeEach } from 'vitest'

// The DB nulls board_id / project_id on chat threads when their board or
// project is deleted. The local copies must follow, or the next thread save
// upserts a dead id and the chat place trigger rejects it (42501).

const deleteResult = { data: null, error: null }
const channelHandlers = {}

vi.mock('../lib/supabase', () => {
  const chain = () => ({
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue({ data: null, error: null }),
    then: (r) => Promise.resolve(deleteResult).then(r),
    catch: (r) => Promise.resolve(deleteResult).catch(r),
  })
  return {
    supabase: {
      from: vi.fn(chain),
      channel: vi.fn((name) => {
        const ch = {
          on: vi.fn((_evt, _filter, handler) => {
            if (!channelHandlers[name]) channelHandlers[name] = handler
            return ch
          }),
          subscribe: vi.fn(() => ch),
          unsubscribe: vi.fn(),
        }
        return ch
      }),
      removeChannel: vi.fn(),
      auth: {
        getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
        onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
      },
    },
  }
})
vi.mock('../lib/projectSync', () => ({
  fetchProjects: vi.fn(),
  insertProject: vi.fn(),
  updateProject: vi.fn(),
  deleteProject: vi.fn(),
  projectToRow: vi.fn((p) => p),
}))
vi.mock('../lib/chatSync', () => ({
  fetchThreads: vi.fn(),
  fetchMessages: vi.fn(),
  upsertThread: vi.fn().mockResolvedValue({ ok: true }),
  upsertMessage: vi.fn().mockResolvedValue({ ok: true }),
  deleteThread: vi.fn().mockResolvedValue({ ok: true }),
}))
vi.mock('../lib/chatAgentLoop', () => ({ runChatLoop: vi.fn() }))
vi.mock('../lib/aiClient', () => ({ streamChat: vi.fn().mockResolvedValue(undefined) }))

import { useChatStore } from '../store/chatStore'
import { useBoardStore } from '../store/boardStore'
import { useProjectsStore } from '../store/projectsStore'
import { useAuthStore } from '../store/authStore'
import * as projectSync from '../lib/projectSync'

function seedChats() {
  useChatStore.setState({
    conversations: {
      c1: { id: 'c1', title: 'On b1', boardId: 'b1', created_at: '1', updated_at: '1' },
      c2: { id: 'c2', title: 'On b2', boardId: 'b2', created_at: '1', updated_at: '1' },
      c3: { id: 'c3', title: 'In p1', projectId: 'p1', created_at: '1', updated_at: '1' },
      c4: { id: 'c4', title: 'In p2', projectId: 'p2', created_at: '1', updated_at: '1' },
    },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  useAuthStore.setState({ user: { id: 'u1' } })
  seedChats()
})

describe('clearChatPlace', () => {
  test('clears only the matching board or project', () => {
    useChatStore.getState().clearChatPlace({ boardId: 'b1' })
    useChatStore.getState().clearChatPlace({ projectId: 'p1' })
    const c = useChatStore.getState().conversations
    expect(c.c1.boardId).toBeUndefined()
    expect(c.c2.boardId).toBe('b2')
    expect(c.c3.projectId).toBeUndefined()
    expect(c.c4.projectId).toBe('p2')
  })
})

describe('deleteProject', () => {
  beforeEach(() => {
    useProjectsStore.setState({
      projects: { p1: { id: 'p1', ownerId: 'u1', name: 'P' } },
      loaded: true,
    })
  })

  test('a successful delete clears projectId on its chats', async () => {
    projectSync.deleteProject.mockResolvedValue({ ok: true })
    await useProjectsStore.getState().deleteProject('p1')
    const c = useChatStore.getState().conversations
    expect(c.c3.projectId).toBeUndefined()
    expect(c.c4.projectId).toBe('p2')
  })

  test('a failed delete leaves its chats in place', async () => {
    projectSync.deleteProject.mockResolvedValue({ ok: false, error: {} })
    await useProjectsStore.getState().deleteProject('p1')
    expect(useChatStore.getState().conversations.c3.projectId).toBe('p1')
  })
})

describe('deleteBoard', () => {
  beforeEach(() => {
    useBoardStore.setState({
      boards: { b1: { id: 'b1' }, b2: { id: 'b2' } },
      columns: {},
      cards: {},
      activeBoardId: 'b1',
    })
  })

  test('a committed delete clears boardId on its chats', async () => {
    vi.useFakeTimers()
    try {
      const p = useBoardStore.getState().deleteBoard('b1')
      await vi.runAllTimersAsync()
      await p
    } finally {
      vi.useRealTimers()
    }
    const c = useChatStore.getState().conversations
    expect(c.c1.boardId).toBeUndefined()
    expect(c.c2.boardId).toBe('b2')
  })

  test('a failed delete leaves its chats on the board', async () => {
    deleteResult.error = { message: 'nope' }
    vi.useFakeTimers()
    try {
      const p = useBoardStore.getState().deleteBoard('b1')
      await vi.runAllTimersAsync()
      await p
    } finally {
      vi.useRealTimers()
      deleteResult.error = null
    }
    expect(useChatStore.getState().conversations.c1.boardId).toBe('b1')
  })
})

describe('realtime boards DELETE', () => {
  test('clears boardId on the deleted board\'s chats', () => {
    useBoardStore.setState({ boards: { b1: { id: 'b1' }, b2: { id: 'b2' } }, subscriptions: [] })
    useBoardStore.getState().subscribeToBoards()
    channelHandlers['boards-changes']({ eventType: 'DELETE', old: { id: 'b1' } })
    expect(useBoardStore.getState().boards.b1).toBeUndefined()
    const c = useChatStore.getState().conversations
    expect(c.c1.boardId).toBeUndefined()
    expect(c.c2.boardId).toBe('b2')
  })
})
