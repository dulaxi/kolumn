import { describe, test, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import CardChecklist from '../components/board/cardDetail/CardChecklist'
import WorkspaceInvitations from '../components/workspace/WorkspaceInvitations'

const src = (p) => readFileSync(resolve(__dirname, '..', p), 'utf8')

// Audit A7: a placeholder is not a name — it vanishes as you type and many
// screen readers skip it. Every field the audit found carries an aria-label.
describe('fields have accessible names (audit A7)', () => {
  test('the checklist add field', () => {
    render(<CardChecklist checklist={[]} setChecklist={vi.fn()} scheduleSave={vi.fn()} />)
    expect(screen.getByRole('textbox', { name: 'New checklist item' })).toBeInTheDocument()
  })

  test('the workspace invite field', () => {
    render(<WorkspaceInvitations sentInvitations={[]} onInvite={vi.fn()} onCancelInvitation={vi.fn()} />)
    expect(screen.getByRole('textbox', { name: 'Invite by email' })).toBeInTheDocument()
  })

  test.each([
    ['components/board/BoardShareModal.jsx', 'aria-label="Invite by email"'],
    ['components/board/Column.jsx', 'aria-label="Section name"'],
    ['components/board/Column.jsx', 'aria-label="WIP limit"'],
    ['components/board/InlineCardEditor.jsx', 'aria-label="Task name"'],
    ['components/board/InlineCardEditor.jsx', 'aria-label="Description"'],
    ['components/layout/WorkspaceDropdown.jsx', 'aria-label="Search workspaces"'],
    ['components/workspace/WorkspaceHeader.jsx', 'aria-label="Workspace name"'],
    ['components/layout/SidebarBoardItem.jsx', 'aria-label="Board name"'],
  ])('%s names its field (%s)', (file, label) => {
    expect(src(file)).toContain(label)
  })
})
