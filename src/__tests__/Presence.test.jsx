import { describe, test, expect, vi, afterEach } from 'vitest'
import { render, screen, act, cleanup } from '@testing-library/react'
import Presence from '../components/ui/presence'
import ConfirmModal from '../components/board/ConfirmModal'
import { MODAL_EXIT_MS } from '../constants/motion'

afterEach(() => { cleanup(); vi.useRealTimers() })

const Harness = ({ value }) => (
  <Presence value={value}>
    {(v, open) => <p data-open={String(open)}>{`Delete ${v}?`}</p>}
  </Presence>
)

describe('Presence', () => {
  test('renders nothing while the value is unset', () => {
    render(<Harness value={null} />)
    expect(screen.queryByText(/Delete/)).toBeNull()
  })

  test('renders open with the value, then keeps the last value closed for MODAL_EXIT_MS', () => {
    vi.useFakeTimers()
    const { rerender } = render(<Harness value="Roadmap" />)
    expect(screen.getByText('Delete Roadmap?')).toHaveAttribute('data-open', 'true')
    rerender(<Harness value={null} />)
    // Still there, still naming the board, now closing.
    expect(screen.getByText('Delete Roadmap?')).toHaveAttribute('data-open', 'false')
    act(() => { vi.advanceTimersByTime(MODAL_EXIT_MS - 1) })
    expect(screen.getByText('Delete Roadmap?')).toBeInTheDocument()
    act(() => { vi.advanceTimersByTime(1) })
    expect(screen.queryByText(/Delete/)).toBeNull()
  })

  test('reopening during the exit cancels the unmount', () => {
    vi.useFakeTimers()
    const { rerender } = render(<Harness value="A" />)
    rerender(<Harness value={null} />)
    act(() => { vi.advanceTimersByTime(MODAL_EXIT_MS / 2) })
    rerender(<Harness value="B" />)
    act(() => { vi.advanceTimersByTime(MODAL_EXIT_MS) })
    expect(screen.getByText('Delete B?')).toHaveAttribute('data-open', 'true')
  })

  test('a ConfirmModal wrapped in it plays the dialog exit (data-state closed) before leaving', () => {
    vi.useFakeTimers()
    const C = ({ id }) => (
      <Presence value={id}>
        {(v, open) => <ConfirmModal open={open} title={`Delete ${v}`} message="Gone for good." onConfirm={() => {}} onCancel={() => {}} />}
      </Presence>
    )
    const { rerender } = render(<C id="Roadmap" />)
    rerender(<C id={null} />)
    const backdrop = document.querySelector('[data-modal-backdrop]')
    expect(backdrop).toHaveAttribute('data-state', 'closed')
    expect(screen.getByText('Delete Roadmap')).toBeInTheDocument()
    act(() => { vi.advanceTimersByTime(MODAL_EXIT_MS) })
    expect(document.querySelector('[data-modal-backdrop]')).toBeNull()
  })
})
