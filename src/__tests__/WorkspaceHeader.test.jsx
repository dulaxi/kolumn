import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import WorkspaceHeader from '../components/workspace/WorkspaceHeader'
import { resolveWorkspaceColorName } from '../constants/colors'

describe('WorkspaceHeader colour picker', () => {
  it('rings the colour the workspace is drawn in, even with no stored colour (design review)', () => {
    const workspace = { id: 'ws-no-colour-1', name: 'No colour', icon: null }
    render(<WorkspaceHeader workspace={workspace} isOwner onRename={vi.fn()} onIconChange={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Change workspace color' }))
    const pressed = screen.getAllByRole('button', { pressed: true })
    expect(pressed).toHaveLength(1)
    const name = resolveWorkspaceColorName(workspace)
    expect(pressed[0].getAttribute('aria-label').toLowerCase()).toBe(name.replace(/-/g, ' '))
  })
})

// Audit DS20: the rename field takes focus as it appears (no 50ms timer), and
// a rename that throws (dropped connection) says so.
describe('WorkspaceHeader rename', () => {
  it('focuses the name field as soon as Rename is pressed', () => {
    const workspace = { id: 'ws-1', name: 'Studio', icon: null }
    render(<WorkspaceHeader workspace={workspace} isOwner onRename={vi.fn()} onIconChange={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Rename workspace' }))
    expect(screen.getByRole('textbox', { name: 'Workspace name' })).toHaveFocus()
  })
})
