import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import CardVisual from '../components/board/CardVisual'

afterEach(() => cleanup())

const card = (over) => ({ id: 'c1', title: 'Send the invoice', completed: false, priority: 'medium', labels: [], checklist: [], ...over })

// Audit DB22 (owner pick C, 2026-12-13): the complete check is neutral until
// done, and only an open high-priority card shows a "High" chip.
describe('card priority on the face', () => {
  it('shows a High chip on an open high-priority card', () => {
    render(<CardVisual card={card({ priority: 'high' })} />)
    expect(screen.getByText('High')).toBeInTheDocument()
  })

  it('shows no chip for medium or low, nor once a high card is done', () => {
    for (const over of [{ priority: 'medium' }, { priority: 'low' }, { priority: 'high', completed: true }]) {
      render(<CardVisual card={card(over)} />)
      expect(screen.queryByText('High')).toBeNull()
      cleanup()
    }
  })
})
