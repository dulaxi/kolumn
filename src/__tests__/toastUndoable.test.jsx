import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'

vi.mock('react-hot-toast', () => {
  const toast = vi.fn(() => 'toast-id-1')
  toast.dismiss = vi.fn()
  return { default: toast }
})

import toast from 'react-hot-toast'
import { showToast } from '../utils/toast'

beforeEach(() => { toast.mockClear(); toast.dismiss.mockClear() })
afterEach(cleanup)

const show = (onUndo) => {
  showToast.undoable('Changed 2 cards', onUndo)
  const [body, opts] = toast.mock.calls.at(-1)
  render(body({ id: 't1' }))
  return opts
}

describe('showToast.undoable', () => {
  it('is a 6 second neutral card with the counter-clockwise arrow', () => {
    const opts = show(vi.fn())
    expect(opts.duration).toBe(6000)
    expect(opts.style.background).toBe('var(--surface-popover)')
    const icon = document.querySelector('.ph-arrow-counter-clockwise')
    expect(icon.style.color).toBe('var(--text-primary)')
    expect(screen.getByText('Changed 2 cards')).toBeInTheDocument()
  })

  it('Undo runs once and dismisses the toast', () => {
    const onUndo = vi.fn()
    show(onUndo)
    const undo = screen.getByRole('button', { name: 'Undo' })
    fireEvent.click(undo)
    fireEvent.click(undo)
    expect(onUndo).toHaveBeenCalledTimes(1)
    expect(toast.dismiss).toHaveBeenCalledWith('t1')
  })
})
