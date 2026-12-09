import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import IconPicker from '../components/board/IconPicker'

// The picker's height must never depend on what it shows: the old phone
// sheet shrank to fit short categories and jumped (2026-12-08).
describe('IconPicker', () => {
  it('keeps the category tabs while searching, so the panel height never changes', () => {
    render(<IconPicker value={null} onChange={() => {}} onClose={() => {}} />)
    expect(screen.getByRole('tablist', { name: 'Icon categories' })).toBeTruthy()
    fireEvent.change(screen.getByPlaceholderText('Search icons'), { target: { value: 'zzzz-no-match' } })
    expect(screen.getByRole('tablist', { name: 'Icon categories' })).toBeTruthy()
    expect(screen.getByText(/No icons match/)).toBeTruthy()
  })

  it('clicking a tab clears the search and shows that category', () => {
    render(<IconPicker value={null} onChange={() => {}} onClose={() => {}} />)
    const input = screen.getByPlaceholderText('Search icons')
    fireEvent.change(input, { target: { value: 'arrow' } })
    fireEvent.click(screen.getByRole('tab', { name: 'Weather' }))
    expect(input.value).toBe('')
    expect(screen.getByRole('tab', { name: 'Weather' }).getAttribute('aria-selected')).toBe('true')
  })

  it('shows Remove icon only when an icon is set, and it clears the icon', () => {
    const onChange = vi.fn()
    const { rerender } = render(<IconPicker value={null} onChange={onChange} onClose={() => {}} />)
    expect(screen.queryByText('Remove icon')).toBeNull()
    rerender(<IconPicker value="heart" onChange={onChange} onClose={() => {}} />)
    fireEvent.click(screen.getByText('Remove icon'))
    expect(onChange).toHaveBeenCalledWith(null)
  })

  it('picking an icon reports it and closes', () => {
    const onChange = vi.fn()
    const onClose = vi.fn()
    render(<IconPicker value={null} onChange={onChange} onClose={onClose} />)
    fireEvent.click(screen.getByRole('button', { name: 'Heart' }))
    expect(onChange).toHaveBeenCalledWith('heart')
    expect(onClose).toHaveBeenCalled()
  })
})
