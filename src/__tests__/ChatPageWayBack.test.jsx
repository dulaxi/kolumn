import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { useRef, useState } from 'react'
import { MemoryRouter, Routes, Route, useLocation, useNavigationType } from 'react-router-dom'

// The conversation body is out of scope: only the top row and Esc matter.
// The composer is a bare textarea, as ChatInput's is.
vi.mock('../components/chat/ChatInput', () => ({ default: () => <textarea aria-label="Message" /> }))
vi.mock('../components/chat/CardRail', () => ({ default: () => null }))
vi.mock('../components/chat/ChatMessage', () => ({ default: () => null }))
// The grow's keyframes are asserted on a spy; the real motion.div stays.
const animateSpy = vi.fn()
vi.mock('motion/react', async (importOriginal) => ({
  ...(await importOriginal()),
  useAnimate: () => [useRef(null), animateSpy],
}))

import ChatPage from '../pages/ChatPage'
import { useChatStore } from '../store/chatStore'
import { useBoardStore } from '../store/boardStore'
import { useProjectsStore } from '../store/projectsStore'
import { useSettingsStore } from '../store/settingsStore'
import { RETURNING_FROM_CHAT_KEY } from '../lib/chatPlaceCrumbs'
import { EXPAND_MS, EASE_DECELERATE } from '../constants/motion'

function Where() {
  const l = useLocation()
  return (
    <>
      <div data-testid="where">{l.pathname}{l.search}</div>
      <div data-testid="state">{JSON.stringify(l.state)}</div>
      <div data-testid="nav-type">{useNavigationType()}</div>
    </>
  )
}

// Stands in for BoardPanel: reads the return marker while rendering, as
// BoardPanel's useState initializer does, before any effect of the commit.
function BoardProbe() {
  const [marker] = useState(() => sessionStorage.getItem(RETURNING_FROM_CHAT_KEY))
  return <div data-testid="marker-at-mount">{marker ?? 'none'}</div>
}
const markerAtMount = () => screen.getByTestId('marker-at-mount').textContent

const renderAt = (entry, before = []) =>
  render(
    <MemoryRouter initialEntries={[...before, entry]} initialIndex={before.length}>
      <Routes>
        <Route path="/threads/:id" element={<ChatPage />} />
        <Route path="/boards" element={<BoardProbe />} />
        <Route path="*" element={null} />
      </Routes>
      <Where />
    </MemoryRouter>,
  )

const where = () => screen.getByTestId('where').textContent
const state = () => JSON.parse(screen.getByTestId('state').textContent)
const esc = () => fireEvent.keyDown(window, { key: 'Escape' })
const navType = () => screen.getByTestId('nav-type').textContent
const BACK_TO = '/boards?board=b1&panel=1&thread=t1'
const RECT = { x: 900, y: 80, width: 340, height: 600 }
// Opened from the board panel's peek: the board + peek entry sits behind it.
const fromPeek = () => renderAt({ pathname: '/threads/t1', state: { fromRect: RECT } }, [BACK_TO])

function thread(extra = {}) {
  return { id: 't1', title: 'Plan the week', starred: false, updated_at: '2026-12-01T00:00:00Z', ...extra }
}

describe('the chat page way back', () => {
  beforeEach(() => {
    animateSpy.mockClear()
    sessionStorage.clear()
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
    renderAt('/threads/t1')
    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(nav).toHaveTextContent('Q3 Launch')
    expect(nav).toHaveTextContent('Launch board')
    expect(nav).toHaveTextContent('Plan the week')
    expect(screen.getByText('Back to board')).toBeInTheDocument()
    expect(screen.getByText('Esc')).toBeInTheDocument()
  })

  it('a deep link: Esc pushes the board panel, peeking this chat, and marks the return', () => {
    renderAt('/threads/t1')
    esc()
    expect(where()).toBe(BACK_TO)
    expect(navType()).toBe('PUSH')
    expect(JSON.parse(markerAtMount())).toEqual({ threadId: 't1', explicit: true })
  })

  it('a deep link: the board crumb pushes the same way', () => {
    renderAt('/threads/t1')
    fireEvent.click(screen.getByRole('button', { name: /Launch board/ }))
    expect(where()).toBe(BACK_TO)
    expect(navType()).toBe('PUSH')
  })

  it('opened from the peek, Esc steps back (navigate -1) instead of pushing', async () => {
    fromPeek()
    await waitFor(() => expect(state()).toEqual({ fromBoard: true }))
    esc()
    expect(where()).toBe(BACK_TO)
    expect(navType()).toBe('POP')
    expect(JSON.parse(markerAtMount())).toEqual({ threadId: 't1', explicit: true })
  })

  it('opened from the peek, mounting marks the return (not explicit), ready for a browser Back', async () => {
    fromPeek()
    await waitFor(() => expect(JSON.parse(sessionStorage.getItem(RETURNING_FROM_CHAT_KEY))).toEqual({ threadId: 't1' }))
  })

  it('a deep link marks nothing on mount', () => {
    renderAt('/threads/t1')
    expect(sessionStorage.getItem(RETURNING_FROM_CHAT_KEY)).toBeNull()
  })

  it('a placeless chat never marks a return, even opened with a rect', () => {
    useChatStore.setState({ conversations: { t1: thread() } })
    renderAt({ pathname: '/threads/t1', state: { fromRect: RECT } })
    expect(sessionStorage.getItem(RETURNING_FROM_CHAT_KEY)).toBeNull()
  })

  it('Esc in the empty composer (whitespace counts) goes back', () => {
    renderAt('/threads/t1')
    const composer = screen.getByRole('textbox', { name: 'Message' })
    composer.focus()
    fireEvent.change(composer, { target: { value: '  \n ' } })
    fireEvent.keyDown(composer, { key: 'Escape' })
    expect(where()).toBe(BACK_TO)
  })

  it('Esc in a composer with text stays', () => {
    renderAt('/threads/t1')
    const composer = screen.getByRole('textbox', { name: 'Message' })
    composer.focus()
    fireEvent.change(composer, { target: { value: 'half a thought' } })
    fireEvent.keyDown(composer, { key: 'Escape' })
    expect(where()).toBe('/threads/t1')
  })

  it('the project crumb opens the project in-app', () => {
    renderAt('/threads/t1')
    fireEvent.click(screen.getByRole('link', { name: 'Q3 Launch' }))
    expect(where()).toBe('/projects/p1')
  })

  it("a board chat whose board isn't in the store: no crumbs, no hint, Esc stays", () => {
    useBoardStore.setState({ boards: {} })
    renderAt('/threads/t1')
    expect(screen.queryByRole('navigation', { name: 'Breadcrumb' })).toBeNull()
    expect(screen.queryByText('Back to board')).toBeNull()
    esc()
    expect(where()).toBe('/threads/t1')
  })

  it('a project chat: project / title, no hint, Esc stays', () => {
    useChatStore.setState({ conversations: { t1: thread({ projectId: 'p1' }) } })
    renderAt('/threads/t1')
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Q3 Launch')
    expect(screen.queryByText('Back to board')).toBeNull()
    esc()
    expect(where()).toBe('/threads/t1')
  })

  it('with the ⋯ menu open, Esc closes the menu and the route stays', async () => {
    renderAt('/threads/t1')
    fireEvent.click(screen.getByRole('button', { name: 'Thread options' }))
    const menu = screen.getByRole('menu')
    fireEvent.keyDown(menu, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    expect(where()).toBe('/threads/t1')
  })

  it('while renaming, Esc cancels the rename and the route stays', () => {
    renderAt('/threads/t1')
    fireEvent.click(screen.getByRole('button', { name: 'Thread options' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Rename' }))
    const input = screen.getByRole('textbox', { name: 'Rename thread' })
    fireEvent.keyDown(input, { key: 'Escape' })
    expect(screen.queryByRole('textbox', { name: 'Rename thread' })).toBeNull()
    expect(where()).toBe('/threads/t1')
  })

  it('an Esc another handler already claimed does nothing', () => {
    renderAt('/threads/t1')
    const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    e.preventDefault()
    window.dispatchEvent(e)
    expect(where()).toBe('/threads/t1')
  })

  it('an open modal keeps Esc', () => {
    renderAt('/threads/t1')
    const modal = document.createElement('div')
    modal.setAttribute('aria-modal', 'true')
    document.body.appendChild(modal)
    esc()
    expect(where()).toBe('/threads/t1')
    modal.remove()
  })

  it.each(['reduced', 'full'])('swaps the grow rect for fromBoard after mount (motion %s), so a refresh does not replay it', async (motion) => {
    useSettingsStore.setState({ motion })
    renderAt({ pathname: '/threads/t1', state: { fromRect: RECT } })
    await waitFor(() => expect(state()).toEqual({ fromBoard: true }))
    expect(where()).toBe('/threads/t1')
    expect(screen.getByRole('heading', { name: 'Plan the week' })).toBeInTheDocument()
  })

  describe('the grow', () => {
    let rectSpy
    beforeEach(() => {
      rectSpy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
        x: 240, y: 0, top: 0, left: 240, width: 1000, height: 2000, right: 1240, bottom: 2000,
      })
    })
    afterEach(() => rectSpy.mockRestore())

    it('scales uniformly (panel width / page width) from the panel\'s top-left, opacity 0.6 → 1, on --dur-expand', () => {
      useSettingsStore.setState({ motion: 'full' })
      renderAt({ pathname: '/threads/t1', state: { fromRect: RECT } })
      expect(animateSpy).toHaveBeenCalledTimes(1)
      const [, keyframes, options] = animateSpy.mock.calls[0]
      expect(keyframes).toEqual({
        x: [900 - 240, 0],
        y: [80 - 0, 0],
        scale: [340 / 1000, 1],
        opacity: [0.6, 1],
      })
      expect(keyframes).not.toHaveProperty('scaleX')
      expect(keyframes).not.toHaveProperty('scaleY')
      expect(options).toEqual({ duration: EXPAND_MS / 1000, ease: EASE_DECELERATE })
    })

    it('does not play under reduced motion', () => {
      renderAt({ pathname: '/threads/t1', state: { fromRect: RECT } })
      expect(animateSpy).not.toHaveBeenCalled()
    })
  })
})
