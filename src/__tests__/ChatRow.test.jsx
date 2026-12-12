import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ChatRow from '../components/chat/ChatRow'
import ChatListPage from '../pages/ChatListPage'
import { useChatStore } from '../store/chatStore'

const ROW_CLASSES =
  'relative w-full flex items-center gap-3 h-[53px] px-3 rounded-lg text-left shadow-[inset_0_-1px_0_var(--border-default)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer group'

describe('ChatRow', () => {
  it('without actions it is itself the button', () => {
    const onOpen = vi.fn()
    render(<ChatRow title="Plan" updatedAt="2026-01-05T00:00:00Z" onOpen={onOpen} />)
    const row = screen.getByRole('button', { name: /Plan/ })
    expect(row.className).toBe(ROW_CLASSES)
    fireEvent.click(row)
    expect(onOpen).toHaveBeenCalled()
  })

  it('with actions it is a div holding them, and the date hides for them', () => {
    render(<ChatRow title="Plan" updatedAt="2026-01-05T00:00:00Z" onOpen={() => {}} actions={<button type="button">Delete</button>} />)
    const row = screen.getByText('Plan').parentElement
    expect(row.tagName).toBe('DIV')
    expect(row.querySelector('span:nth-child(2)').className).toContain('group-hover:invisible')
  })

  it('no date, no crash', () => {
    render(<ChatRow title="Fresh" onOpen={() => {}} />)
    expect(screen.getByText('Fresh')).toBeTruthy()
  })

  it('is the Chats page row too, with the same classes as before', () => {
    useChatStore.setState({
      conversations: { c1: { id: 'c1', title: 'Kept chat', created_at: '2026-07-26T10:00:00.000Z', updated_at: '2026-07-26T10:00:00.000Z' } },
      messages: { c1: [] },
    })
    render(<MemoryRouter><ChatListPage /></MemoryRouter>)
    const row = screen.getByText('Kept chat').parentElement
    expect(row.className).toBe(ROW_CLASSES)
    expect(row.querySelector('[aria-label="Delete conversation"]')).toBeTruthy()
  })
})
