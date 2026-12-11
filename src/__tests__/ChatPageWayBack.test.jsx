import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'

// The conversation body is out of scope: only the top row and Esc matter.
vi.mock('../components/chat/ChatInput', () => ({ default: () => <div data-testid="composer" /> }))
vi.mock('../components/chat/CardRail', () => ({ default: () => null }))
vi.mock('../components/chat/ChatMessage', () => ({ default: () => null }))

import ChatPage from '../pages/ChatPage'
import { useChatStore } from '../store/chatStore'
import { useBoardStore } from '../store/boardStore'
import { useProjectsStore } from '../store/projectsStore'
import { useSettingsStore } from '../store/settingsStore'

function Where() {
  const l = useLocation()
  return (
    <>
      <div data-testid="where">{l.pathname}{l.search}</div>
      <div data-testid="state">{JSON.stringify(l.state)}</div>
    </>
  )
}

const renderAt = (entry) =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/chat/:id" element={<ChatPage />} />
        <Route path="*" element={null} />
      </Routes>
      <Where />
    </MemoryRouter>,
  )

const where = () => screen.getByTestId('where').textContent
const state = () => JSON.parse(screen.getByTestId('state').textContent)
const esc = () => fireEvent.keyDown(window, { key: 'Escape' })

function thread(extra = {}) {
  return { id: 't1', title: 'Plan the week', starred: false, updated_at: '2026-12-01T00:00:00Z', ...extra }
}

describe('the chat page way back', () => {
  beforeEach(() => {
    useSettingsStore.setState({ motion: 'reduced' })
    useChatStore.setState({
      conversations: { t1: thread({ boardId: 'b1' }) },
      messages: { t1: [] },
      streaming: {},
      ensureMessagesLoaded: vi.fn(),
      setActiveConversation: vi.fn(),
    })
    useBoardStore.setState({
      boards: { b1: { id: 'b1', name: 'Launch board', icon: 'rocket', project_id: 'p1' } },
      ensureAllCardsLoaded: vi.fn(),
    })
    useProjectsStore.setState({ projects: { p1: { id: 'p1', name: 'Q3 Launch' } } })
  })

  it('shows project / board / title and the Esc hint for a board chat', () => {
    renderAt('/chat/t1')
    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(nav).toHaveTextContent('Q3 Launch')
    expect(nav).toHaveTextContent('Launch board')
    expect(nav).toHaveTextContent('Plan the week')
    expect(screen.getByText('Back to board')).toBeInTheDocument()
    expect(screen.getByText('Esc')).toBeInTheDocument()
  })

  it('Esc with no layer open goes back to the board panel, peeking this chat', () => {
    renderAt('/chat/t1')
    esc()
    expect(where()).toBe('/boards?board=b1&panel=1&chat=t1')
    expect(state()).toEqual({ fromChat: true })
  })

  it('the board crumb goes back the same way', () => {
    renderAt('/chat/t1')
    fireEvent.click(screen.getByRole('button', { name: /Launch board/ }))
    expect(where()).toBe('/boards?board=b1&panel=1&chat=t1')
    expect(state()).toEqual({ fromChat: true })
  })

  it('the project crumb opens the project in-app', () => {
    renderAt('/chat/t1')
    fireEvent.click(screen.getByRole('link', { name: 'Q3 Launch' }))
    expect(where()).toBe('/projects/p1')
  })

  it("a board chat whose board isn't in the store: no crumbs, no hint, Esc stays", () => {
    useBoardStore.setState({ boards: {} })
    renderAt('/chat/t1')
    expect(screen.queryByRole('navigation', { name: 'Breadcrumb' })).toBeNull()
    expect(screen.queryByText('Back to board')).toBeNull()
    esc()
    expect(where()).toBe('/chat/t1')
  })

  it('a project chat: project / title, no hint, Esc stays', () => {
    useChatStore.setState({ conversations: { t1: thread({ projectId: 'p1' }) } })
    renderAt('/chat/t1')
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Q3 Launch')
    expect(screen.queryByText('Back to board')).toBeNull()
    esc()
    expect(where()).toBe('/chat/t1')
  })

  it('with the ⋯ menu open, Esc closes the menu and the route stays', async () => {
    renderAt('/chat/t1')
    fireEvent.click(screen.getByRole('button', { name: 'Conversation options' }))
    const menu = screen.getByRole('menu')
    fireEvent.keyDown(menu, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    expect(where()).toBe('/chat/t1')
  })

  it('while renaming, Esc cancels the rename and the route stays', () => {
    renderAt('/chat/t1')
    fireEvent.click(screen.getByRole('button', { name: 'Conversation options' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Rename' }))
    const input = screen.getByRole('textbox', { name: 'Rename conversation' })
    fireEvent.keyDown(input, { key: 'Escape' })
    expect(screen.queryByRole('textbox', { name: 'Rename conversation' })).toBeNull()
    expect(where()).toBe('/chat/t1')
  })

  it('an Esc another handler already claimed does nothing', () => {
    renderAt('/chat/t1')
    const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    e.preventDefault()
    window.dispatchEvent(e)
    expect(where()).toBe('/chat/t1')
  })

  it('an open modal keeps Esc', () => {
    renderAt('/chat/t1')
    const modal = document.createElement('div')
    modal.setAttribute('aria-modal', 'true')
    document.body.appendChild(modal)
    esc()
    expect(where()).toBe('/chat/t1')
    modal.remove()
  })

  it.each(['reduced', 'full'])('clears the grow rect after mount (motion %s), so a refresh does not replay it', async (motion) => {
    useSettingsStore.setState({ motion })
    renderAt({ pathname: '/chat/t1', state: { fromRect: { x: 900, y: 80, width: 340, height: 600 } } })
    await waitFor(() => expect(state()).toBeNull())
    expect(where()).toBe('/chat/t1')
    expect(screen.getByRole('heading', { name: 'Plan the week' })).toBeInTheDocument()
  })
})
