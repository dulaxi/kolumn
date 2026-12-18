import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import WorkspaceMembers from '../components/workspace/WorkspaceMembers'
import { useProfilePictureStore } from '../store/profilePictureStore'

afterEach(() => cleanup())

const members = [
  { user_id: 'me', display_name: 'Verify', role: 'owner' },
  { user_id: 'sam', display_name: 'Sam Rivera', role: 'member' },
]

const renderIt = (onRemove) =>
  render(<WorkspaceMembers members={members} membersLoaded currentUserId="me" isOwner onRemove={onRemove} />)

// Audit DS15 (owner pick B, 2026-12-13): removing a member asks first.
describe('WorkspaceMembers remove', () => {
  it('asks before removing, and removes on confirm', async () => {
    const onRemove = vi.fn()
    renderIt(onRemove)
    await userEvent.click(screen.getByRole('button', { name: 'Remove Sam Rivera' }))
    expect(onRemove).not.toHaveBeenCalled()
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Remove Sam Rivera?')
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(onRemove).toHaveBeenCalledWith('sam')
  })

  it('cancel keeps the member', async () => {
    const onRemove = vi.fn()
    renderIt(onRemove)
    await userEvent.click(screen.getByRole('button', { name: 'Remove Sam Rivera' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onRemove).not.toHaveBeenCalled()
    // The dialog plays its 200ms close, then leaves.
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  })
})

// You see your picture on your own row; a teammate's row stays initials.
describe('WorkspaceMembers pictures', () => {
  it('shows a picture on your row and initials on a teammate\'s', () => {
    useProfilePictureStore.setState({ picture: { style: '1d', seed: 3, colour: 'Lime' }, loaded: true })
    renderIt(vi.fn())
    const [mine, theirs] = screen.getAllByRole('listitem')
    expect(mine.querySelector('svg[viewBox="0 0 24 24"]')).not.toBeNull()
    expect(theirs.querySelector('svg[viewBox="0 0 24 24"]')).toBeNull()
    expect(theirs).toHaveTextContent('SR')
    useProfilePictureStore.setState({ picture: null, loaded: false })
  })
})
