import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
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
