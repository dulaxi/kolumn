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

// Audit A8/A9: a checklist item's text is a named textbox and a tab stop;
// focusing it starts the edit, as a click does.
describe('checklist item text from the keyboard', () => {
  test('focus edits the item', async () => {
    const { act } = await import('@testing-library/react')
    render(<CardChecklist checklist={[{ id: 'i1', text: 'Draft', done: false }]} setChecklist={vi.fn()} scheduleSave={vi.fn()} />)
    const item = screen.getByRole('textbox', { name: 'Checklist item' })
    expect(item).toHaveAttribute('tabindex', '0')
    act(() => { item.focus() })
    const editing = screen.getByRole('textbox', { name: 'Checklist item' })
    expect(editing).toHaveAttribute('contenteditable', 'true')
  })
})
