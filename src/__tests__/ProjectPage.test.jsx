import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'

vi.mock('../lib/contextFiles', () => ({
  fetchContextFiles: vi.fn().mockResolvedValue([]),
  uploadContextFile: vi.fn(),
  deleteContextFile: vi.fn(),
  validateContextFile: vi.fn(),
  subscribeContextFiles: () => () => {},
  contextFilesVersion: () => 0,
}))

import ProjectPage from '../pages/ProjectPage'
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
        <Route path="/projects/:id" element={<ProjectPage />} />
        <Route path="*" element={null} />
      </Routes>
      <Where />
    </MemoryRouter>,
  )

const project = (extra = {}) => ({
  id: 'p1', name: 'Q3 Launch', ownerId: 'me', goal: 'Ship it', instructions: '', archivedAt: null,
  created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-02T00:00:00Z', ...extra,
})

describe('ProjectPage', () => {
  let createConversation
  beforeEach(() => {
    createConversation = vi.fn(() => 'c-new')
    useAuthStore.setState({ user: { id: 'me' }, profile: {} })
    useSettingsStore.setState({ pins: [] })
    useProjectsStore.setState({ loaded: true, loadError: false, projects: { p1: project(), p2: project({ id: 'p2', name: 'Other' }) } })
    useBoardStore.setState({
      boards: {
        b1: { id: 'b1', name: 'Roadmap', project_id: 'p1', icon: null },
        b2: { id: 'b2', name: 'Elsewhere', project_id: 'p2', icon: null },
      },
      cards: {},
      ensureAllCardsLoaded: vi.fn(),
      setActiveBoard: vi.fn(),
    })
    useChatStore.setState({
      conversations: {
        c1: { id: 'c1', title: 'Plan the launch', projectId: 'p1', updated_at: '2026-01-05T00:00:00Z' },
        c2: { id: 'c2', title: 'Unrelated chat', projectId: 'p2', updated_at: '2026-01-06T00:00:00Z' },
        c3: { id: 'c3', title: 'Roadmap chat', boardId: 'b1', updated_at: '2026-01-04T00:00:00Z' },
      },
      messages: {},
      createConversation,
      addMessage: vi.fn(),
      sendMessage: vi.fn(),
    })
  })

  it('renders the breadcrumb Projects / Q3 Launch', () => {
    renderAt('/projects/p1')
    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(within(nav).getByText('Projects')).toBeTruthy()
    expect(within(nav).getByText('Q3 Launch')).toBeTruthy()
  })

  it('lists only this project\'s boards', () => {
    renderAt('/projects/p1')
    expect(screen.getByText('Roadmap')).toBeTruthy()
    expect(screen.queryByText('Elsewhere')).toBeNull()
  })

  it('lists only this project\'s chats', () => {
    renderAt('/projects/p1')
    expect(screen.getByText('Plan the launch')).toBeTruthy()
    expect(screen.queryByText('Unrelated chat')).toBeNull()
  })

  it('opening a board activates it and goes to /boards?board=', () => {
    renderAt('/projects/p1')
    fireEvent.click(screen.getByRole('button', { name: 'Open Roadmap' }))
    expect(useBoardStore.getState().setActiveBoard).toHaveBeenCalledWith('b1')
    expect(screen.getByTestId('where').textContent).toBe('/boards?board=b1')
  })

  it('submitting the chat box creates a chat in the project', () => {
    renderAt('/projects/p1')
    fireEvent.change(screen.getByPlaceholderText('New thread in Q3 Launch'), { target: { value: 'hello' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    expect(createConversation).toHaveBeenCalledWith('New thread', { projectId: 'p1' })
    expect(screen.getByTestId('where').textContent).toBe('/threads/c-new')
  })

  it('as a non-owner: no New board, no edit controls, a menu with Pin only, and the chat box (audit DS21)', () => {
    useProjectsStore.setState({ projects: { p1: project({ ownerId: 'sam' }) } })
    renderAt('/projects/p1')
    expect(screen.queryByText('New board')).toBeNull()
    expect(screen.queryByRole('button', { name: /^(edit|add)/i })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /project actions/i }))
    expect(screen.getByRole('menuitem', { name: /pin/i })).toBeTruthy()
    expect(screen.queryByRole('menuitem', { name: /rename|archive|delete/i })).toBeNull()
    expect(screen.getByPlaceholderText('New thread in Q3 Launch')).toBeTruthy()
  })

  it('as the owner: New board card and the actions menu are there', () => {
    renderAt('/projects/p1')
    expect(screen.getByText('New board')).toBeTruthy()
    expect(screen.getByRole('button', { name: /project actions/i })).toBeTruthy()
  })

  it('New board asks the global modal to file the board under this project', () => {
    const seen = vi.fn((e) => e.detail)
    window.addEventListener('kolumn:create-board', seen)
    renderAt('/projects/p1')
    fireEvent.click(screen.getByText('New board'))
    window.removeEventListener('kolumn:create-board', seen)
    expect(seen).toHaveReturnedWith({ projectId: 'p1' })
  })

  it('archive navigates back to /projects', () => {
    const archiveProject = vi.fn()
    useProjectsStore.setState({ archiveProject })
    renderAt('/projects/p1')
    fireEvent.click(screen.getByRole('button', { name: /project actions/i }))
    fireEvent.click(screen.getByRole('menuitem', { name: /archive/i }))
    expect(archiveProject).toHaveBeenCalledWith('p1')
    expect(screen.getByTestId('where').textContent).toBe('/projects')
  })

  it('the rename field caps the name at 120', () => {
    renderAt('/projects/p1')
    fireEvent.click(screen.getByRole('button', { name: /project actions/i }))
    fireEvent.click(screen.getByRole('menuitem', { name: /rename/i }))
    expect(screen.getByLabelText('Rename project').maxLength).toBe(120)
  })

  it('a failed load shows an error state (not a blank page) and retries', () => {
    const hydrate = vi.fn()
    useProjectsStore.setState({ loaded: true, loadError: true, projects: {}, hydrate })
    renderAt('/projects/p1')
    expect(screen.getByRole('heading', { name: "Couldn't load this project" })).toBeTruthy()
    expect(hydrate).toHaveBeenCalledTimes(1)
  })

  it('the context rail stays reachable below lg (stacked under the main column)', () => {
    renderAt('/projects/p1')
    const rail = screen.getByText('This project uses').closest('aside')
    expect(rail.className).not.toMatch(/(^|\s)hidden(\s|$)/)
    expect(rail.parentElement.className).toMatch(/flex-col/)
    expect(rail.parentElement.className).toMatch(/lg:flex-row/)
  })

  it('while projects load it shows a skeleton, not a blank page', () => {
    useProjectsStore.setState({ loaded: false })
    renderAt('/projects/p1')
    expect(screen.getByTestId('project-skeleton')).toBeTruthy()
    expect(screen.queryByText('Q3 Launch')).toBeNull()
  })

  it('the ⋯ menu sits on the breadcrumb, not beside the title', () => {
    renderAt('/projects/p1')
    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(within(nav).getByRole('button', { name: /project actions/i })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 1, name: 'Q3 Launch' }).parentElement.querySelector('button')).toBeNull()
  })

  it('rename is a one-line field with the focus-blue underline', () => {
    const renameProject = vi.fn()
    useProjectsStore.setState({ renameProject })
    renderAt('/projects/p1')
    fireEvent.click(screen.getByRole('button', { name: /project actions/i }))
    fireEvent.click(screen.getByRole('menuitem', { name: /rename/i }))
    const field = screen.getByLabelText('Rename project')
    expect(field.tagName).toBe('INPUT')
    expect(field.className).toContain('focus:border-[var(--border-focus)]')
    fireEvent.change(field, { target: { value: 'Q4 Launch' } })
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(renameProject).toHaveBeenCalledWith('p1', 'Q4 Launch')
  })

  it('a chat row is the shared ChatRow: a link to the chat, its board chats named', () => {
    renderAt('/projects/p1')
    const link = screen.getByRole('link', { name: 'Plan the launch' })
    expect(link.getAttribute('href')).toBe('/threads/c1')
    // The project's boards' chats are listed too, the board named (owner, 2026-12-13).
    expect(screen.getByRole('link', { name: 'Roadmap chat' })).toBeTruthy()
    expect(screen.getByText(/^Roadmap board · /)).toBeTruthy()
    expect(screen.queryByText('Unrelated chat')).toBeNull()
    fireEvent.click(link)
    expect(screen.getByTestId('where').textContent).toBe('/threads/c1')
  })

  it('an unknown id renders the not-found state', () => {
    renderAt('/projects/nope')
    expect(screen.queryByText('Q3 Launch')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Project not found' })).toBeTruthy()
    expect(screen.queryByPlaceholderText(/new chat in/i)).toBeNull()
  })
})
