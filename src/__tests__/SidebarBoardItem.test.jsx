import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SidebarBoardItem from '../components/layout/SidebarBoardItem'

const board = { id: 'b1', name: 'Hiring', icon: 'users-three' }

// The board glyph is ink on every row: a grey icon read as a disabled board
// (owner's call 2026-12-09). The open board is marked by fill, not colour.
describe('SidebarBoardItem icon', () => {
  it.each([[false], [true]])('is ink when active=%s', (active) => {
    const { container } = render(<SidebarBoardItem board={board} active={active} editable />)
    const glyph = container.querySelector('[data-board-glyph]')
    expect(glyph.querySelector('[class*="ph-users-three"]')).not.toBeNull()
    expect(glyph.getAttribute('class')).toContain('text-[var(--text-primary)]')
    expect(glyph.getAttribute('class')).not.toContain('text-[var(--text-secondary)]')
  })
})

// Audit A1: board switching is the sidebar's main job, so a row must work
// from the keyboard — a real button, the open board marked current, F2 to
// rename where the mouse double-clicks.
describe('SidebarBoardItem keyboard', () => {
  it('Tab reaches the board and Enter / Space open it', async () => {
    const onSelect = vi.fn()
    render(<SidebarBoardItem board={board} onSelect={onSelect} />)
    await userEvent.tab()
    const open = screen.getByRole('button', { name: 'Hiring' })
    expect(open).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard(' ')
    expect(onSelect).toHaveBeenCalledTimes(2)
    expect(onSelect).toHaveBeenCalledWith('b1')
  })

  it('a mouse click anywhere on the row still opens it once', async () => {
    const onSelect = vi.fn()
    render(<SidebarBoardItem board={board} onSelect={onSelect} />)
    await userEvent.click(screen.getByText('Hiring'))
    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it('marks the open board aria-current', () => {
    const { rerender } = render(<SidebarBoardItem board={board} active />)
    expect(screen.getByRole('button', { name: 'Hiring' })).toHaveAttribute('aria-current', 'page')
    rerender(<SidebarBoardItem board={board} active={false} />)
    expect(screen.getByRole('button', { name: 'Hiring' })).not.toHaveAttribute('aria-current')
  })

  it('F2 starts a rename on an editable board only', async () => {
    const onStartRename = vi.fn()
    const { rerender } = render(<SidebarBoardItem board={board} onStartRename={onStartRename} />)
    screen.getByRole('button', { name: 'Hiring' }).focus()
    await userEvent.keyboard('{F2}')
    expect(onStartRename).not.toHaveBeenCalled()
    rerender(<SidebarBoardItem board={board} editable onStartRename={onStartRename} />)
    screen.getByRole('button', { name: 'Hiring' }).focus()
    await userEvent.keyboard('{F2}')
    expect(onStartRename).toHaveBeenCalledWith(board)
  })

  it('the rename field is named', () => {
    render(<SidebarBoardItem board={board} renaming renameValue="Hiring" />)
    expect(screen.getByRole('textbox', { name: 'Board name' })).toBeInTheDocument()
  })

  it('the row draws the open button\'s focus ring', () => {
    render(<SidebarBoardItem board={board} />)
    const open = screen.getByRole('button', { name: 'Hiring' })
    expect(open.className).toContain('outline-none')
    expect(open.closest('.group').className).toContain('has-[[data-row-open]:focus-visible]:outline-[var(--border-focus)]')
  })
})
