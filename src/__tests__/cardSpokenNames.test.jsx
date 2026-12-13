import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import CardVisual from '../components/board/CardVisual'

afterEach(() => cleanup())

const card = (over) => ({ id: 'c1', title: 'Send the invoice', completed: false, priority: 'medium', labels: [], checklist: [], ...over })
const noop = () => {}

// Audit A20 + A23 (owner, 2026-12-13): what the card shows only in colour or a
// tooltip is also spoken: who is assigned, who is here, and a picked or
// marked card.
describe('card names for screen readers', () => {
  it('names the assignees, not their initials', () => {
    render(<CardVisual card={card({ assignees: ['Sam Rivera', 'Robin'] })} />)
    const spoken = screen.getByText('Assigned to Sam Rivera, Robin')
    expect(spoken).toHaveClass('sr-only')
    // the initials beside it are hidden from screen readers
    expect(spoken.nextElementSibling).toHaveAttribute('aria-hidden', 'true')
  })

  it('names who is here now', () => {
    render(<CardVisual card={card()} watchers={[{ name: 'Robin', color: null }]} />)
    expect(screen.getByText('Here now: Robin')).toHaveClass('sr-only')
  })

  it('says selected on a picked card, and the composer mark', () => {
    render(<CardVisual card={card()} onClick={noop} isSelected />)
    expect(screen.getByRole('button', { name: 'Task: Send the invoice, selected' })).toBeInTheDocument()
    cleanup()
    render(<CardVisual card={card()} onClick={noop} mark="working" />)
    expect(screen.getByRole('button', { name: 'Task: Send the invoice, Kolumn is working on it' })).toBeInTheDocument()
    cleanup()
    render(<CardVisual card={card()} onClick={noop} />)
    expect(screen.getByRole('button', { name: 'Task: Send the invoice' })).toBeInTheDocument()
  })
})
