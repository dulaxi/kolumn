import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, within, waitFor, act } from '@testing-library/react'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'

vi.mock('../lib/contextFiles', () => ({
  fetchContextFiles: vi.fn().mockResolvedValue({ ok: true, data: [] }),
  uploadContextFile: vi.fn(),
  deleteContextFile: vi.fn(),
  validateContextFile: vi.fn(),
}))
// The board itself is out of scope here; the panel sits over it.
vi.mock('../components/board/BoardView', () => ({ default: () => <div data-testid="board-view" /> }))
vi.mock('../components/board/PresenceBar', () => ({ default: () => null }))

import BoardsPage from '../pages/BoardsPage'
import { useProjectsStore } from '../store/projectsStore'
import { useAuthStore } from '../store/authStore'
import { useBoardStore } from '../store/boardStore'
import { useChatStore } from '../store/chatStore'
import { useSettingsStore } from '../store/settingsStore'

function Where() {
  const l = useLocation()
  return <div data-testid="where">{l.pathname}{l.search}</div>
}

const renderAt = (url) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/boards" element={<BoardsPage />} />
        <Route path="*" element={null} />
      </Routes>
      <Where />
    </MemoryRouter>,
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

  it('clicking a chat shows the read-only peek', () => {
    renderAt('/boards?board=b1&panel=1')
    fireEvent.click(screen.getByText('Sort To do by due date'))
    expect(where()).toContain('chat=c1')
    expect(ensureMessagesLoaded).toHaveBeenCalledWith('c1')
    expect(screen.getAllByRole('button', { name: /Open chat/ }).length).toBeGreaterThan(0)
    expect(screen.getByText('Done. To do is now in date order.')).toBeTruthy()
    expect(screen.getByText(/· 2 messages/)).toBeTruthy()
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('← returns to the list', () => {
    renderAt('/boards?board=b1&panel=1')
    fireEvent.click(screen.getByText('Sort To do by due date'))
    fireEvent.click(screen.getByRole('button', { name: 'Back to chats' }))
    expect(where()).not.toContain('chat=')
    expect(where()).toContain('panel=1')
    expect(screen.getByText('Chats')).toBeTruthy()
  })

  it('Open chat goes to the chat page', () => {
    renderAt('/boards?board=b1&panel=1&chat=c1')
    const footer = screen.getAllByRole('button', { name: /Open chat/ }).at(-1)
    fireEvent.click(footer)
    expect(where()).toBe('/chat/c1')
  })

  it('"New chat" creates a board chat and opens it', () => {
    renderAt('/boards?board=b1&panel=1')
    fireEvent.click(screen.getByRole('button', { name: 'New chat' }))
    expect(createConversation).toHaveBeenCalledWith('New chat', { boardId: 'b1' })
    expect(where()).toBe('/chat/c-new')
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
})
