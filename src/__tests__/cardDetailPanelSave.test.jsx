import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('../lib/supabase', () => {
  const { createMockSupabase } = require('./mocks/supabase')
  return { supabase: createMockSupabase() }
})
vi.mock('../utils/logger', () => ({ logError: vi.fn(), logInfo: vi.fn() }))
vi.mock('../utils/toast', () => ({
  showToast: { error: vi.fn(), warn: vi.fn(), success: vi.fn(), info: vi.fn(), delete: vi.fn(), restore: vi.fn() },
}))
vi.mock('../components/board/DynamicIcon', () => ({ default: () => null }))
vi.mock('../components/board/IconPicker', () => ({ default: () => null }))

import { render, screen, fireEvent, act, cleanup } from '@testing-library/react'
import CardDetailPanel from '../components/board/CardDetailPanel'
import { useBoardStore } from '../store/boardStore'
import { useAuthStore } from '../store/authStore'

const baseCard = {
  id: 'c1', board_id: 'b1', column_id: 'col1', position: 0,
  title: 'Write brief', description: '', priority: 'medium', due_date: null,
  assignee_name: '', assignees: [], assignee_refs: [], checklist: [], icon: null,
  completed: false, archived: false, updated_at: '2026-12-12T10:00:00Z',
}

let updateCard
beforeEach(() => {
  updateCard = vi.fn()
  useAuthStore.setState({ user: { id: 'u1' }, profile: { id: 'u1', display_name: 'Alice' } })
  useBoardStore.setState({
    boards: { b1: { id: 'b1', name: 'Launch', workspace_id: null } },
    columns: { col1: { id: 'col1', board_id: 'b1', title: 'To do', position: 0 } },
    cards: { c1: { ...baseCard } },
    labels: {},
    cardLabels: {},
    attachments: {},
    updateCard,
    fetchAttachments: vi.fn(),
  })
})
afterEach(cleanup)

const escape = () => fireEvent.keyDown(document.body, { key: 'Escape' })

describe('CardDetailPanel saving', () => {
  test('Escape while typing the description keeps what was typed (audit B2)', () => {
    render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    fireEvent.click(screen.getByText('Add a description…'))
    const editor = document.querySelector('[contenteditable="true"]:not(span)')
    // jsdom has no layout-backed innerText; the component reads the property.
    editor.innerText = 'Ship it Friday'
    fireEvent.input(editor)
    act(() => { escape() })
    const sent = updateCard.mock.calls.map((c) => c[1])
    expect(sent.some((u) => u.description === 'Ship it Friday')).toBe(true)
  })

  test('autosave sends only the fields the form changed (audit B9)', () => {
    render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    const title = screen.getByText('Write brief')
    title.textContent = 'Write the brief'
    fireEvent.input(title)
    fireEvent.blur(title)
    // A collaborator changes the priority while this form is dirty.
    act(() => {
      useBoardStore.setState((s) => ({
        cards: { ...s.cards, c1: { ...s.cards.c1, priority: 'high', updated_at: '2026-12-12T10:00:05Z' } },
      }))
    })
    act(() => { escape() })
    expect(updateCard).toHaveBeenCalled()
    for (const [, updates] of updateCard.mock.calls) {
      expect(updates).not.toHaveProperty('priority')
    }
    expect(updateCard.mock.calls.at(-1)[1]).toEqual({ title: 'Write the brief' })
  })

  test('clearing the title puts the saved title back on blur (audit B27)', () => {
    render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    const title = screen.getByText('Write brief')
    title.textContent = ''
    fireEvent.input(title)
    fireEvent.blur(title)
    expect(title.textContent).toBe('Write brief')
  })
})

// Audit A8/A9: the title and description are named textboxes, and the
// description (click-to-edit) is reachable from the keyboard: focusing it
// starts the edit, as a click does.
describe('CardDetailPanel editors from the keyboard', () => {
  test('title and description are named textboxes', () => {
    render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    expect(screen.getByRole('textbox', { name: 'Task title' })).toHaveAttribute('contenteditable', 'true')
    const desc = screen.getByRole('textbox', { name: 'Description' })
    expect(desc).toHaveAttribute('tabindex', '0')
    expect(desc).toHaveAttribute('aria-placeholder', 'Add a description…')
  })

  test('focusing the description starts editing it', () => {
    render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    act(() => { screen.getByRole('textbox', { name: 'Description' }).focus() })
    const desc = screen.getByRole('textbox', { name: 'Description' })
    expect(desc).toHaveAttribute('contenteditable', 'true')
    expect(desc).toHaveFocus()
  })
})
