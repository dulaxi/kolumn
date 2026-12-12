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
  it('opens on click', () => {
    const { onOpen } = setup()
    fireEvent.click(screen.getByText('Wedding'))
    expect(onOpen).toHaveBeenCalled()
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
