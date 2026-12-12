import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import ProjectCard from '../components/projects/ProjectCard'

const project = { id: 'p1', ownerId: 'me', name: 'Wedding', goal: 'Plan the day', archivedAt: null }
const stats = { boards: [], boardNames: '', done: 0, total: 0, lastEdited: '2026-01-01T00:00:00Z', memberNames: [] }

function setup(props = {}) {
  const fns = { onOpen: vi.fn(), onTogglePin: vi.fn(), onArchive: vi.fn(), onUnarchive: vi.fn(), onDelete: vi.fn() }
  render(<ProjectCard project={project} stats={stats} pinned={false} canEdit {...fns} {...props} />)
  return fns
}

describe('ProjectCard', () => {
  it('renders an empty project', () => {
    setup()
    expect(screen.getByText('No boards yet')).toBeTruthy()
    expect(screen.getByText('0/0')).toBeTruthy()
    expect(screen.getByText('Plan the day')).toBeTruthy()
  })
  it('truncates the board names line', () => {
    setup({ stats: { ...stats, boards: [{ id: 'b' }], boardNames: 'A · B' } })
    expect(screen.getByText('A · B').className).toContain('truncate')
  })
  it('opens from its full-size open button, the first thing in the card', () => {
    const { onOpen } = setup()
    const open = screen.getByRole('button', { name: 'Open Wedding' })
    expect(open.parentElement.firstElementChild).toBe(open)
    expect(open.className).toContain('absolute inset-0')
    fireEvent.click(open)
    expect(onOpen).toHaveBeenCalledTimes(1)
  })
  it('is a div with real buttons, not a role=link wrapper (DESIGN.md §4 Board card)', () => {
    setup()
    expect(screen.queryByRole('link')).toBeNull()
    const card = screen.getByRole('button', { name: 'Open Wedding' }).parentElement
    expect(card.tagName).toBe('DIV')
    expect(card.className).toContain('has-[[data-card-open]:focus-visible]:outline-2')
    // The ⋯ paints above the open button.
    expect(screen.getByRole('button', { name: /project actions/i }).parentElement.className).toContain('relative')
  })
  it('shows at most three member avatars, side by side, then +N', () => {
    setup({ stats: { ...stats, memberNames: ['Ann', 'Ben', 'Cat', 'Dan', 'Eve'] } })
    const row = screen.getByRole('img', { name: /Members: Ann, Ben, Cat, Dan, Eve/ })
    expect(row.className).not.toMatch(/-space-x/)
    expect(row.querySelectorAll('.rounded-full')).toHaveLength(3)
    expect(row.textContent).toContain('+2')
  })
  it('menu: pin toggles, archive calls back', () => {
    const f = setup()
    fireEvent.click(screen.getByRole('button', { name: /project actions/i }))
    fireEvent.click(screen.getByRole('menuitem', { name: /^pin/i }))
    expect(f.onTogglePin).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: /project actions/i }))
    fireEvent.click(screen.getByRole('menuitem', { name: /archive/i }))
    expect(f.onArchive).toHaveBeenCalled()
  })
  it('hides archive and delete when not editable', () => {
    setup({ canEdit: false })
    fireEvent.click(screen.getByRole('button', { name: /project actions/i }))
    expect(screen.queryByRole('menuitem', { name: /archive/i })).toBeNull()
    expect(screen.queryByRole('menuitem', { name: /delete/i })).toBeNull()
  })
  it('delete goes through a confirm', () => {
    const f = setup()
    fireEvent.click(screen.getByRole('button', { name: /project actions/i }))
    fireEvent.click(screen.getByRole('menuitem', { name: /delete/i }))
    expect(f.onDelete).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(f.onDelete).toHaveBeenCalled()
  })
})
