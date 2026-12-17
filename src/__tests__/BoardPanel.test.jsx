import { describe, it, expect, beforeEach, vi } from 'vitest'
import { StrictMode } from 'react'
import { render, screen, fireEvent, within, waitFor, act } from '@testing-library/react'
import { MemoryRouter, Routes, Route, useLocation, createMemoryRouter, RouterProvider } from 'react-router-dom'

vi.mock('../lib/contextFiles', () => ({
  fetchContextFiles: vi.fn().mockResolvedValue({ ok: true, data: [] }),
  uploadContextFile: vi.fn(),
  deleteContextFile: vi.fn(),
  validateContextFile: vi.fn(),
  subscribeContextFiles: () => () => {},
  contextFilesVersion: () => 0,
}))
// The board itself is out of scope here; the panel sits over it.
vi.mock('../components/board/BoardView', () => ({ default: () => <div data-testid="board-view" /> }))
vi.mock('../components/board/PresenceBar', () => ({ default: () => null }))
// The real ChatPage rides along for the round trip; its body is out of scope.
vi.mock('../components/chat/ChatInput', () => ({ default: () => <textarea aria-label="Message" /> }))
vi.mock('../components/chat/CardRail', () => ({ default: () => null }))

import BoardsPage from '../pages/BoardsPage'
import ChatPage from '../pages/ChatPage'
import { useProjectsStore } from '../store/projectsStore'
import { useAuthStore } from '../store/authStore'
import { useBoardStore } from '../store/boardStore'
import { useChatStore } from '../store/chatStore'
import { useSettingsStore } from '../store/settingsStore'
import { useAgentStore } from '../store/agentStore'

function Where() {
  const l = useLocation()
  return <div data-testid="where">{l.pathname}{l.search}</div>
}

// StrictMode, as in main.jsx: effects run twice on mount, which is exactly
// what the ?board= sync has to survive.
const renderAt = (url) =>
  render(
    <StrictMode>
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path="/boards" element={<BoardsPage />} />
          <Route path="*" element={null} />
        </Routes>
        <Where />
      </MemoryRouter>
    </StrictMode>,
  )

const where = () => screen.getByTestId('where').textContent
const project = (extra = {}) => ({
  id: 'p1', name: 'Q3 Launch', ownerId: 'me', goal: '', instructions: '', archivedAt: null,
  created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-02T00:00:00Z', ...extra,
})

function setBoard(extra = {}) {
  useBoardStore.setState((s) => ({
    boards: { ...s.boards, b1: { ...s.boards.b1, ...extra } },
  }))
}

describe('the board panel', () => {
  let createConversation, setBoardProject, setActiveBoard, ensureMessagesLoaded

  beforeEach(() => {
    createConversation = vi.fn(() => 'c-new')
    setBoardProject = vi.fn()
    ensureMessagesLoaded = vi.fn()
    setActiveBoard = vi.fn((id) => useBoardStore.setState({ activeBoardId: id }))
    useAuthStore.setState({ user: { id: 'me' }, profile: null })
    useSettingsStore.setState({ pins: [] })
    useProjectsStore.setState({
      loaded: true,
      projects: {
        p1: project(),
        p2: project({ id: 'p2', name: 'Not mine', ownerId: 'someone' }),
        p3: project({ id: 'p3', name: 'Old one', archivedAt: '2026-01-03T00:00:00Z' }),
      },
    })
    useBoardStore.setState({
      loading: false,
      activeBoardId: 'b1',
      boards: {
        b1: { id: 'b1', name: 'Welcome', owner_id: 'me', project_id: null, instructions: '' },
        b2: { id: 'b2', name: 'Other board', owner_id: 'me', project_id: null, instructions: '' },
      },
      columns: {},
      cards: {},
      setActiveBoard,
      setBoardProject,
      setBoardInstructions: vi.fn(() => true),
      fetchArchivedCount: vi.fn(),
      fetchArchivedCards: vi.fn(),
    })
    useChatStore.setState({
      conversations: {
        c1: { id: 'c1', title: 'Sort To do by due date', boardId: 'b1', updated_at: '2026-01-05T00:00:00Z' },
        c2: { id: 'c2', title: 'Another board chat', boardId: 'b2', updated_at: '2026-01-06T00:00:00Z' },
        c3: { id: 'c3', title: 'Project chat', projectId: 'p1', updated_at: '2026-01-06T00:00:00Z' },
      },
      messages: {
        c1: [
          { id: 'm1', role: 'user', text: 'Sort To do by due date, soonest first' },
          { id: 'm2', role: 'assistant', text: 'Done. To do is now in date order.' },
        ],
      },
      createConversation,
      ensureMessagesLoaded,
    })
  })

  it('the header button opens the panel and sets panel=1', () => {
    renderAt('/boards?board=b1')
    expect(screen.queryByRole('complementary', { name: 'Board details' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Board details' }))
    expect(screen.getByRole('complementary', { name: 'Board details' })).toBeTruthy()
    expect(where()).toContain('panel=1')
    expect(screen.getByText('This board uses')).toBeTruthy()
  })

  it('in a project, the panel shows "Part of Q3 Launch"', () => {
    setBoard({ project_id: 'p1' })
    renderAt('/boards?board=b1&panel=1')
    const link = screen.getByRole('link', { name: /Part of Q3 Launch/ })
    expect(link.getAttribute('href')).toBe('/projects/p1')
  })

  it('outside a project it does not', () => {
    renderAt('/boards?board=b1&panel=1')
    expect(screen.queryByText(/Part of/)).toBeNull()
    expect(screen.queryByText(/Also uses the project/)).toBeNull()
  })

  it('says what else it uses from the project, leaving out empty clauses', async () => {
    setBoard({ project_id: 'p1' })
    useProjectsStore.setState((s) => ({ projects: { ...s.projects, p1: project({ instructions: 'Be brief.' }) } }))
    renderAt('/boards?board=b1&panel=1')
    expect(await screen.findByText('Also uses the project’s instructions.')).toBeTruthy()
  })

  it('the title reads "Q3 Launch / Welcome" in a project', () => {
    setBoard({ project_id: 'p1' })
    renderAt('/boards?board=b1')
    const h1 = screen.getByRole('heading', { level: 1 })
    expect(h1.textContent).toBe('Q3 Launch / Welcome')
    const link = within(h1).getByRole('link', { name: /Q3 Launch/ })
    fireEvent.click(link)
    expect(where()).toBe('/projects/p1')
  })

  it('and plain "Welcome" outside one', () => {
    renderAt('/boards?board=b1')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Welcome')
  })

  it('lists only this board\'s chats', () => {
    renderAt('/boards?board=b1&panel=1')
    expect(screen.getByText('Sort To do by due date')).toBeTruthy()
    expect(screen.queryByText('Another board chat')).toBeNull()
    expect(screen.queryByText('Project chat')).toBeNull()
  })

  it('a board with no chats says so under the heading', () => {
    useChatStore.setState({ conversations: {} })
    renderAt('/boards?board=b1&panel=1')
    expect(screen.getByText('No threads on this board yet.')).toBeTruthy()
  })

  it('clicking a chat shows the read-only peek', () => {
    renderAt('/boards?board=b1&panel=1')
    fireEvent.click(screen.getByText('Sort To do by due date'))
    expect(where()).toContain('thread=c1')
    expect(ensureMessagesLoaded).toHaveBeenCalledWith('c1')
    expect(screen.getAllByRole('button', { name: /Open thread/ }).length).toBeGreaterThan(0)
    expect(screen.getByText('Done. To do is now in date order.')).toBeTruthy()
    expect(screen.getByText(/· 2 messages/)).toBeTruthy()
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('a peek whose messages are still loading shows a skeleton, then the messages', async () => {
    let finish
    ensureMessagesLoaded.mockImplementation(() => new Promise((r) => { finish = r }))
    useChatStore.setState((st) => ({ messages: { ...st.messages, c1: [] } }))
    renderAt('/boards?board=b1&panel=1&thread=c1')
    expect(screen.getByTestId('peek-skeleton')).toBeTruthy()
    await act(async () => {
      useChatStore.setState((st) => ({ messages: { ...st.messages, c1: [{ id: 'm9', role: 'user', text: 'Loaded now' }] } }))
      finish()
    })
    expect(screen.queryByTestId('peek-skeleton')).toBeNull()
    expect(screen.getByText('Loaded now')).toBeTruthy()
  })

  it('both panel states share one header: the title on the left, × on the right', () => {
    renderAt('/boards?board=b1&panel=1')
    const listClose = screen.getByRole('button', { name: 'Close' })
    const listHeader = listClose.closest('div.h-bar')
    expect(listHeader).toBeTruthy()
    fireEvent.click(screen.getByText('Sort To do by due date'))
    const peekHeader = screen.getByRole('button', { name: 'Close' }).closest('div.h-bar')
    expect(peekHeader.className).toBe(listHeader.className)
  })

  it('← returns to the list', () => {
    renderAt('/boards?board=b1&panel=1')
    fireEvent.click(screen.getByText('Sort To do by due date'))
    fireEvent.click(screen.getByRole('button', { name: 'Back to threads' }))
    expect(where()).not.toContain('thread=')
    expect(where()).toContain('panel=1')
    expect(screen.getByText('Threads')).toBeTruthy()
  })

  it('Open thread goes to the chat page', () => {
    renderAt('/boards?board=b1&panel=1&thread=c1')
    const footer = screen.getAllByRole('button', { name: /Open thread/ }).at(-1)
    fireEvent.click(footer)
    expect(where()).toBe('/threads/c1')
  })

  describe('back from the chat page', () => {
    const KEY = 'kolumn:returning-from-chat'
    const PEEK = '/boards?board=b1&panel=1&thread=c1'
    const RECT = { x: 900, y: 80, width: 340, height: 600 }
    const aside = () => screen.getByRole('complementary', { name: 'Board details' })
    const marker = () => JSON.parse(sessionStorage.getItem(KEY))

    // A real data router: its navigate(-1) is a POP, the way the browser's
    // Back reaches /boards (MemoryRouter + a fake popstate never re-renders).
    function renderRouter(initialEntries, initialIndex = initialEntries.length - 1) {
      const router = createMemoryRouter(
        [
          { path: '/boards', element: <BoardsPage /> },
          { path: '/threads/:id', element: <ChatPage /> },
          { path: '*', element: null },
        ],
        { initialEntries, initialIndex },
      )
      render(<StrictMode><RouterProvider router={router} /></StrictMode>)
      return router
    }

    beforeEach(() => {
      sessionStorage.clear()
      useSettingsStore.setState({ motion: 'full' })
      useBoardStore.setState({ ensureAllCardsLoaded: vi.fn() })
    })

    it("the browser's Back (a POP) from a chat opened on the peek plays the shrink, and clears the marker", async () => {
      const router = renderRouter([PEEK, { pathname: '/threads/c1', state: { fromRect: RECT } }])
      // Mounting the chat page, opened from the peek, set the marker.
      await waitFor(() => expect(marker()).toEqual({ threadId: 'c1' }))
      await act(() => router.navigate(-1))
      expect(router.state.historyAction).toBe('POP')
      expect(aside().style.opacity).toBe('0')
      expect(aside().style.transform).toContain('scale(1.04)')
      expect(sessionStorage.getItem(KEY)).toBeNull()
    })

    it('Esc on a deep-linked chat (a PUSH, explicit marker) plays the shrink', async () => {
      renderRouter(['/threads/c1'])
      await screen.findByRole('heading', { name: 'Sort To do by due date' })
      expect(sessionStorage.getItem(KEY)).toBeNull()
      fireEvent.keyDown(window, { key: 'Escape' })
      expect(aside().style.opacity).toBe('0')
      expect(sessionStorage.getItem(KEY)).toBeNull()
    })

    it('a PUSH to the board with a non-explicit marker does not play, and clears it', async () => {
      const router = renderRouter(['/elsewhere'])
      sessionStorage.setItem(KEY, JSON.stringify({ threadId: 'c1' }))
      await act(() => router.navigate(PEEK))
      expect(router.state.historyAction).toBe('PUSH')
      expect(aside().style.opacity).toBe('')
      expect(sessionStorage.getItem(KEY)).toBeNull()
    })

    it('never under reduced motion (the marker is still cleared)', async () => {
      useSettingsStore.setState({ motion: 'reduced' })
      const router = renderRouter([PEEK, { pathname: '/threads/c1', state: { fromRect: RECT } }])
      await waitFor(() => expect(marker()).toEqual({ threadId: 'c1' }))
      await act(() => router.navigate(-1))
      expect(aside().style.opacity).toBe('')
      expect(sessionStorage.getItem(KEY)).toBeNull()
    })

    it('not for a marker naming another chat', async () => {
      const router = renderRouter(['/elsewhere'])
      sessionStorage.setItem(KEY, JSON.stringify({ threadId: 'other', explicit: true }))
      await act(() => router.navigate(PEEK))
      expect(aside().style.opacity).toBe('')
    })
  })

  it('"New thread" creates a board thread and opens it', () => {
    renderAt('/boards?board=b1&panel=1')
    fireEvent.click(screen.getByRole('button', { name: 'New thread' }))
    expect(createConversation).toHaveBeenCalledWith('New thread', { boardId: 'b1' })
    expect(where()).toBe('/threads/c-new')
  })

  it('× closes the panel', () => {
    renderAt('/boards?board=b1&panel=1')
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(where()).not.toContain('panel=1')
    expect(screen.queryByRole('complementary', { name: 'Board details' })).toBeNull()
  })

  it('?board= switches the active board', () => {
    renderAt('/boards?board=b2')
    expect(setActiveBoard).toHaveBeenCalledWith('b2')
    expect(where()).toContain('board=b2')
  })

  it('"Move to project → Q3 Launch" moves the board', async () => {
    renderAt('/boards?board=b1')
    fireEvent.click(screen.getByRole('button', { name: 'Board actions' }))
    const sub = await screen.findByRole('menuitem', { name: /Move to project/ })
    act(() => { fireEvent.keyDown(sub, { key: 'ArrowRight' }) })
    const target = await screen.findByRole('menuitemradio', { name: 'Q3 Launch' })
    expect(screen.getByRole('menuitemradio', { name: 'No project' }).getAttribute('aria-checked')).toBe('true')
    expect(screen.queryByRole('menuitemradio', { name: 'Not mine' })).toBeNull()
    expect(screen.queryByRole('menuitemradio', { name: 'Old one' })).toBeNull()
    fireEvent.click(target)
    await waitFor(() => expect(setBoardProject).toHaveBeenCalledWith('b1', 'p1'))
  })

  it('a cold load honours ?board= over the restored board and keeps panel and chat', async () => {
    useChatStore.setState((s) => ({
      conversations: { ...s.conversations, t1: { id: 't1', title: 'Thread on b2', boardId: 'b2', updated_at: '2026-01-05T00:00:00Z' } },
    }))
    const all = useBoardStore.getState().boards
    // Empty store, still loading: what a new tab sees before fetchBoards lands.
    useBoardStore.setState({ boards: {}, activeBoardId: null, loading: true })
    renderAt('/boards?board=b2&panel=1&thread=t1')
    // fetchBoards: boards, the localStorage-restored active board and
    // loading:false arrive in one set().
    act(() => { useBoardStore.setState({ boards: all, activeBoardId: 'b1', loading: false }) })
    await waitFor(() => expect(useBoardStore.getState().activeBoardId).toBe('b2'))
    expect(setActiveBoard.mock.calls.map((c) => c[0])).toEqual(['b2'])
    expect(where()).toContain('board=b2')
    expect(where()).toContain('panel=1')
    expect(where()).toContain('thread=t1')
    expect(screen.getByText('Thread on b2')).toBeTruthy()
  })

  it('a cold load without a loading phase still honours ?board=', async () => {
    const all = useBoardStore.getState().boards
    useBoardStore.setState({ boards: {}, activeBoardId: null, loading: false })
    renderAt('/boards?board=b2&panel=1')
    act(() => { useBoardStore.setState({ boards: all, activeBoardId: 'b1' }) })
    await waitFor(() => expect(useBoardStore.getState().activeBoardId).toBe('b2'))
    expect(setActiveBoard.mock.calls.map((c) => c[0])).toEqual(['b2'])
    expect(where()).toContain('board=b2')
    expect(where()).toContain('panel=1')
  })

  it('a board change from the store is mirrored into the URL', () => {
    renderAt('/boards?board=b1&panel=1')
    act(() => { useBoardStore.setState({ activeBoardId: 'b2' }) })
    expect(where()).toContain('board=b2')
    expect(setActiveBoard).not.toHaveBeenCalled()
  })

  it('a member who does not own the board cannot edit its instructions', () => {
    setBoard({ owner_id: 'someone', instructions: 'Keep titles short.' })
    renderAt('/boards?board=b1&panel=1')
    expect(screen.getByText('Keep titles short.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull()
  })

  it('the owner can', () => {
    renderAt('/boards?board=b1&panel=1')
    expect(screen.getByRole('button', { name: 'Edit' })).toBeTruthy()
  })

  it('ignores ?thread= for a chat on another board', () => {
    renderAt('/boards?board=b1&panel=1&thread=c2')
    expect(screen.queryByRole('button', { name: 'Back to threads' })).toBeNull()
    expect(screen.getByText('Threads')).toBeTruthy()
    expect(screen.queryByText('Another board chat')).toBeNull()
  })


  it('a warm mount of ?board= with boards loaded lands on that board and keeps chat', async () => {
    useChatStore.setState((s) => ({
      conversations: { ...s.conversations, t1: { id: 't1', title: 'Thread on b2', boardId: 'b2', updated_at: '2026-01-05T00:00:00Z' } },
    }))
    renderAt('/boards?board=b2&panel=1&thread=t1')
    await waitFor(() => expect(useBoardStore.getState().activeBoardId).toBe('b2'))
    expect(setActiveBoard.mock.calls.every((c) => c[0] === 'b2')).toBe(true)
    expect(where()).toContain('board=b2')
    expect(where()).toContain('thread=t1')
    expect(screen.getByText('Thread on b2')).toBeTruthy()
  })

  it('on a session board the badge toggles the session panel, which swaps with the board panel', () => {
    setBoard({ agent_session_id: 's1' })
    useAgentStore.setState({
      sessions: { s1: { id: 's1', title: 'Landing page redesign', tool: 'claude-code', status: 'working', updated_at: new Date().toISOString(), needs_you_count: 0, failed_count: 0 } },
      sessionActivity: {},
      fetchSessionActivity: vi.fn().mockResolvedValue(0),
      subscribeSessionActivity: vi.fn(() => () => {}),
    })
    renderAt('/boards?board=b1&panel=1&thread=c1')
    // Two copies, one per width: inline from sm up, its own line on a phone
    // (CSS hides the other; jsdom applies no CSS).
    const [badge, phoneBadge] = screen.getAllByRole('button', { name: /Claude Code · Working/ })
    expect(badge.className).toContain('max-sm:hidden')
    expect(phoneBadge.className).toContain('sm:hidden')
    expect(badge.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(badge)
    expect(where()).toContain('panel=session')
    expect(where()).not.toContain('thread=')
    expect(screen.getByRole('complementary', { name: 'Agent session' })).toBeTruthy()
    expect(screen.queryByRole('complementary', { name: 'Board details' })).toBeNull()
    expect(badge.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: 'Board details' }).getAttribute('aria-pressed')).toBe('false')

    fireEvent.click(screen.getByRole('button', { name: 'Board details' }))
    expect(where()).toContain('panel=1')
    expect(screen.queryByRole('complementary', { name: 'Agent session' })).toBeNull()

    fireEvent.click(badge)
    fireEvent.click(badge)
    expect(where()).not.toContain('panel=')
    expect(screen.queryByRole('complementary', { name: 'Agent session' })).toBeNull()
  })

  it('?panel=session on a board without a session opens nothing', () => {
    renderAt('/boards?board=b1&panel=session')
    expect(screen.queryByRole('complementary', { name: 'Agent session' })).toBeNull()
    expect(screen.queryByRole('complementary', { name: 'Board details' })).toBeNull()
  })

})
