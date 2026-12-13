import { describe, test, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// Mock stores
vi.mock('../store/boardStore', () => ({
  useBoardStore: vi.fn((sel) => sel({ updateCard: vi.fn() })),
}))
vi.mock('../store/authStore', () => ({
  useAuthStore: vi.fn((sel) => sel({ profile: { display_name: 'Test' } })),
}))
vi.mock('../store/settingsStore', () => ({
  useSettingsStore: vi.fn((sel) => sel({ font: 'mona-sans' })),
}))

import Card from '../components/board/Card'

const MOCK_CARD = {
  id: 'card-1',
  title: 'Test Task',
  description: '',
  labels: [],
  priority: 'medium',
  due_date: null,
  checklist: [],
  assignee_name: '',
  task_number: 1,
  completed: false,
  icon: null,
}

describe('Card a11y', () => {
  test('renders as a semantic button element', () => {
    const onClick = vi.fn()
    render(<Card card={MOCK_CARD} onClick={onClick} onComplete={vi.fn()} isSelected={false} />)

    const button = screen.getByRole('button', { name: /task: test task/i })
    expect(button).toBeInTheDocument()
    expect(button.tagName).toBe('BUTTON')
  })

  test('is keyboard-activatable with Enter', async () => {
    const onClick = vi.fn()
    render(<Card card={MOCK_CARD} onClick={onClick} onComplete={vi.fn()} isSelected={false} />)

    const button = screen.getByRole('button', { name: /task: test task/i })
    button.focus()
    await userEvent.keyboard('{Enter}')

    expect(onClick).toHaveBeenCalledWith('card-1')
  })

  test('has visible focus indicator (not just outline-none)', () => {
    const { container } = render(<Card card={MOCK_CARD} onClick={vi.fn()} onComplete={vi.fn()} isSelected={false} />)

    // The open button sits inside the card's border, so the card draws the
    // ring on its own edge while that button has keyboard focus.
    const button = screen.getByRole('button', { name: /task: test task/i })
    expect(button).toHaveAttribute('data-card-open')
    expect(container.firstChild.className).toMatch(/has-\[\[data-card-open\]:focus-visible\]:outline-2/)
  })
})

// Audit A2/A3: on the board the card's open button is the keyboard drag
// handle (one tab stop per card); the sortable wrapper is not focusable.
describe('SortableCard keyboard handle', () => {
  test('the wrapper is not a tab stop and the open button carries the drag instructions', async () => {
    const { DndContext } = await import('@dnd-kit/core')
    const { SortableContext } = await import('@dnd-kit/sortable')
    const { default: SortableCard } = await import('../components/board/SortableCard')
    const { container } = render(
      <DndContext>
        <SortableContext items={['card-1']}>
          <SortableCard card={MOCK_CARD} onClick={vi.fn()} onComplete={vi.fn()} isSelected={false} />
        </SortableContext>
      </DndContext>,
    )
    const open = screen.getByRole('button', { name: /task: test task/i })
    expect(open).toHaveAttribute('aria-describedby')
    expect(open).not.toHaveAttribute('aria-roledescription')
    const wrapper = container.querySelector('.rounded-2xl')
    expect(wrapper).not.toHaveAttribute('tabindex')
    expect(wrapper).not.toHaveAttribute('role')
  })
})
