import { describe, test, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const mockUpdateCard = vi.fn()
const mockDeleteCard = vi.fn()

vi.mock('../store/boardStore', () => ({
  useBoardStore: vi.fn((sel) => sel({
    cards: {
      c1: {
        id: 'c1', title: 'Untitled task', description: '', assignee_name: '', assignees: [],
        priority: 'medium', due_date: '', labels: [], checklist: [], icon: null, task_number: 1,
        board_id: 'b1',
      },
    },
    boards: { b1: { id: 'b1', workspace_id: null } },
    _tempIdMap: {},
    updateCard: mockUpdateCard,
    deleteCard: mockDeleteCard,
  })),
}))
vi.mock('../store/authStore', () => ({
  useAuthStore: vi.fn((sel) => sel({
    profile: { display_name: 'Alice', icon: null, color: 'bg-blue-200' },
  })),
}))
vi.mock('../store/workspacesStore', () => ({
  useWorkspacesStore: Object.assign(
    vi.fn((sel) => sel({ members: {}, fetchMembers: vi.fn() })),
    { getState: () => ({ fetchMembers: vi.fn() }) },
  ),
}))
vi.mock('../lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => Promise.resolve({ data: [], error: null }),
      }),
    }),
  },
}))
vi.mock('../components/board/DynamicIcon', () => ({
  default: ({ name }) => <span data-testid="icon">{name}</span>,
}))
vi.mock('../components/board/IconPicker', () => ({ default: () => null }))

import InlineCardEditor from '../components/board/InlineCardEditor'

beforeEach(() => {
  mockUpdateCard.mockClear()
  mockDeleteCard.mockClear()
})

describe('InlineCardEditor', () => {
  test('Save button calls updateCard with entered title', async () => {
    const onDone = vi.fn()
    render(<InlineCardEditor cardId="c1" onDone={onDone} />)

    const titleInput = screen.getByPlaceholderText('Task name')
    await userEvent.clear(titleInput)
    await userEvent.type(titleInput, 'My new task')

    screen.getByText('Save').click()
    expect(mockUpdateCard).toHaveBeenCalledWith('c1', expect.objectContaining({
      title: 'My new task',
    }))
    expect(onDone).toHaveBeenCalled()
  })

  test('Save with empty title calls onDone without updateCard', async () => {
    const onDone = vi.fn()
    render(<InlineCardEditor cardId="c1" onDone={onDone} />)

    // Title defaults to empty (Untitled task is cleared to '')
    screen.getByText('Save').click()
    expect(mockUpdateCard).not.toHaveBeenCalled()
    expect(onDone).toHaveBeenCalled()
  })

  test('Enter key saves', async () => {
    const onDone = vi.fn()
    render(<InlineCardEditor cardId="c1" onDone={onDone} />)

    const titleInput = screen.getByPlaceholderText('Task name')
    await userEvent.type(titleInput, 'Enter task{Enter}')
    expect(mockUpdateCard).toHaveBeenCalledWith('c1', expect.objectContaining({
      title: 'Enter task',
    }))
  })

  test('Discard deletes card', () => {
    const onDone = vi.fn()
    render(<InlineCardEditor cardId="c1" onDone={onDone} />)
    screen.getByText('Discard').click()
    expect(mockDeleteCard).toHaveBeenCalledWith('c1', { silent: true })
    expect(onDone).toHaveBeenCalled()
  })

  test('Escape on a blank new task deletes it', async () => {
    const onDone = vi.fn()
    render(<InlineCardEditor cardId="c1" onDone={onDone} />)
    await userEvent.keyboard('{Escape}')
    expect(mockDeleteCard).toHaveBeenCalledWith('c1', { silent: true })
    expect(mockUpdateCard).not.toHaveBeenCalled()
    expect(onDone).toHaveBeenCalled()
  })

  test('Escape with a typed title saves instead', async () => {
    const onDone = vi.fn()
    render(<InlineCardEditor cardId="c1" onDone={onDone} />)
    await userEvent.type(screen.getByPlaceholderText('Task name'), 'Keep me{Escape}')
    expect(mockDeleteCard).not.toHaveBeenCalled()
    expect(mockUpdateCard).toHaveBeenCalledWith('c1', expect.objectContaining({ title: 'Keep me' }))
  })

  const tick = () => new Promise((r) => setTimeout(r, 5))

  test('closing a blank new task some other way deletes it', async () => {
    const { unmount } = render(<InlineCardEditor cardId="c1" onDone={vi.fn()} />)
    unmount()
    await tick()
    expect(mockDeleteCard).toHaveBeenCalledWith('c1', { silent: true })
  })

  test('closing some other way keeps a typed title', async () => {
    const { unmount } = render(<InlineCardEditor cardId="c1" onDone={vi.fn()} />)
    await userEvent.type(screen.getByPlaceholderText('Task name'), 'Half typed')
    unmount()
    await tick()
    expect(mockDeleteCard).not.toHaveBeenCalled()
    expect(mockUpdateCard).toHaveBeenCalledWith('c1', expect.objectContaining({ title: 'Half typed' }))
  })

  test('after Save the unmount does nothing more', async () => {
    const { unmount } = render(<InlineCardEditor cardId="c1" onDone={vi.fn()} />)
    screen.getByText('Save').click()
    unmount()
    await tick()
    expect(mockDeleteCard).not.toHaveBeenCalled()
  })

  // Audit B4: a draft with no title but other content keeps that content.
  test('Save with only a description keeps it, as an Untitled task', async () => {
    const onDone = vi.fn()
    render(<InlineCardEditor cardId="c1" onDone={onDone} />)
    await userEvent.type(screen.getByPlaceholderText('Add a description…'), 'Call the venue')
    screen.getByText('Save').click()
    expect(mockUpdateCard).toHaveBeenCalledWith('c1', expect.objectContaining({
      title: 'Untitled task',
      description: 'Call the venue',
    }))
    expect(onDone).toHaveBeenCalled()
  })

  // Audit B3: Enter only saves from the editor's own title/description.
  test('Enter on the Discard button discards instead of saving', async () => {
    const onDone = vi.fn()
    render(<InlineCardEditor cardId="c1" onDone={onDone} />)
    await userEvent.type(screen.getByPlaceholderText('Task name'), 'Draft')
    const discard = screen.getByText('Discard')
    discard.focus()
    await userEvent.keyboard('{Enter}')
    expect(mockUpdateCard).not.toHaveBeenCalled()
    expect(mockDeleteCard).toHaveBeenCalled()
  })

  test('Enter already handled by a child (label search) does not save the editor', () => {
    const onDone = vi.fn()
    render(<InlineCardEditor cardId="c1" onDone={onDone} />)
    const title = screen.getByPlaceholderText('Task name')
    const e = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    e.preventDefault()
    title.dispatchEvent(e)
    expect(mockUpdateCard).not.toHaveBeenCalled()
    expect(onDone).not.toHaveBeenCalled()
  })

  test('an IME composition Enter in the title does not save', () => {
    const onDone = vi.fn()
    render(<InlineCardEditor cardId="c1" onDone={onDone} />)
    const title = screen.getByPlaceholderText('Task name')
    title.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, isComposing: true }))
    expect(onDone).not.toHaveBeenCalled()
  })

  test('Title input auto-focuses', () => {
    render(<InlineCardEditor cardId="c1" onDone={vi.fn()} />)
    expect(screen.getByPlaceholderText('Task name')).toHaveFocus()
  })
})
