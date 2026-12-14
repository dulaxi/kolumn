import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ChatRow from '../components/chat/ChatRow'
import ChatListItem from '../components/chat/ChatListItem'
import ChatListPage from '../pages/ChatListPage'
import { useChatStore } from '../store/chatStore'
import { useBoardStore } from '../store/boardStore'

const inRouter = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('ChatRow', () => {
  it('with `to` the title is a link stretched over the 64px row', () => {
    inRouter(<ChatRow title="Plan" detail="3h ago" to="/threads/c1" />)
    const link = screen.getByRole('link', { name: 'Plan' })
    expect(link.getAttribute('href')).toBe('/threads/c1')
    expect(link.className).toContain('after:inset-0')
    const row = link.parentElement.parentElement
    expect(row.className).toContain('h-16')
    expect(row.className).toContain('rounded-2xl')
    expect(screen.getByText('3h ago').className).toContain('text-footnote')
  })

  it('with `onOpen` the title is a button', () => {
    const onOpen = vi.fn()
    render(<ChatRow title="Plan" onOpen={onOpen} />)
    fireEvent.click(screen.getByRole('button', { name: 'Plan' }))
    expect(onOpen).toHaveBeenCalled()
  })

  it('the menu hides until hover, focus or touch, and stays while open', () => {
    const { rerender } = render(<ChatRow title="Plan" onOpen={() => {}} menu={<button type="button">More</button>} />)
    const slot = screen.getByRole('button', { name: 'More' }).parentElement
    expect(slot.className).toContain('opacity-0')
    expect(slot.className).toContain('group-hover:opacity-100')
    expect(slot.className).toContain('[@media(pointer:coarse)]:opacity-100')
    rerender(<ChatRow title="Plan" onOpen={() => {}} menu={<button type="button">More</button>} menuOpen />)
    expect(slot.className).toContain('opacity-100')
  })
})

describe('ChatListItem', () => {
  beforeEach(() => {
    useChatStore.setState({
      conversations: { c1: { id: 'c1', title: 'Plan', updated_at: '2026-12-01T00:00:00Z' } },
      messages: {},
    })
  })

  it('stars and renames from its ⋯ menu', () => {
    inRouter(<ChatListItem chat={useChatStore.getState().conversations.c1} to="/threads/c1" />)
    fireEvent.click(screen.getByRole('button', { name: 'More options for Plan' }))
    expect(screen.getAllByRole('menuitem').map((m) => m.textContent)).toEqual(['Star', 'Rename', 'Delete'])
    fireEvent.click(screen.getByRole('menuitem', { name: 'Star' }))
    expect(useChatStore.getState().conversations.c1.starred).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'More options for Plan' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Rename' }))
    const field = screen.getByLabelText('Thread title')
    fireEvent.change(field, { target: { value: 'Launch plan' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(useChatStore.getState().conversations.c1.title).toBe('Launch plan')
  })
})

describe('Chats page', () => {
  beforeEach(() => {
    useBoardStore.setState({ boards: {} })
  })

  it('shows skeleton rows, not the empty state, until the threads have loaded', () => {
    useChatStore.setState({ conversations: {}, messages: {}, threadsLoaded: false })
    inRouter(<ChatListPage />)
    expect(screen.getByTestId('chat-list-skeleton')).toBeTruthy()
    expect(screen.queryByText('Looking to start a thread?')).toBeNull()
  })

  it('shows the empty state once loaded with no chats', () => {
    useChatStore.setState({ conversations: {}, messages: {}, threadsLoaded: true })
    inRouter(<ChatListPage />)
    expect(screen.getByText('Looking to start a thread?')).toBeTruthy()
  })

  it('puts starred chats under their own heading first', () => {
    const at = new Date().toISOString()
    useChatStore.setState({
      threadsLoaded: true,
      conversations: {
        a: { id: 'a', title: 'Plain', updated_at: at },
        b: { id: 'b', title: 'Kept', starred: true, updated_at: '2026-01-01T00:00:00Z' },
      },
      messages: {},
    })
    inRouter(<ChatListPage />)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Starred', 'Today'])
    expect(screen.getAllByRole('link').map((l) => l.textContent)).toEqual(['Kept', 'Plain'])
  })

  it('is titled Chats', () => {
    useChatStore.setState({ conversations: {}, messages: {}, threadsLoaded: true })
    inRouter(<ChatListPage />)
    expect(screen.getByRole('heading', { level: 1, name: 'Threads' })).toBeTruthy()
  })
})
