import { describe, test, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import SidebarBoardItem from '../components/layout/SidebarBoardItem'
import { useSettingsStore } from '../store/settingsStore'

// Pinning reads the ordered `pins` list in settingsStore; a pinned board
// shows only under Pinned (sidebarBoardList.test.js), and every row pins and
// unpins from its ⋯ menu.

const board = (id, name) => ({ id, name, icon: 'kanban', owner_id: 'u1', workspace_id: null })

const renderItem = (props) =>
  render(
    <MemoryRouter>
      <SidebarBoardItem board={board('b1', 'Launch plan')} active={false} {...props} />
    </MemoryRouter>,
  )

// A sidebar row's one trailing control is its ⋯ menu (owner, 2026-12-15):
// hidden until the row is hovered, like claude.ai's sidebar rows.
const classOf = (el) => el.getAttribute('class') || ''
// A bare opacity-0 hides it at rest; group-hover:opacity-0 merely contains
// the substring, so tell them apart by word boundary.
const hiddenAtRest = (el) => /(^|\s)opacity-0(\s|$)/.test(classOf(el))

const openMenu = async (props) => {
  const { default: userEvent } = await import('@testing-library/user-event')
  renderItem(props)
  await userEvent.click(screen.getByRole('button', { name: 'More options for Launch plan' }))
  return userEvent
}
const items = () => screen.getAllByRole('menuitem').map((i) => i.textContent.trim())

describe('the sidebar row menu', () => {
  test('the ⋯ is the only trailing control, and hidden at rest', () => {
    renderItem({ pinned: true, deletable: true })
    const more = screen.getByRole('button', { name: 'More options for Launch plan' })
    expect(hiddenAtRest(more)).toBe(true)
    expect(classOf(more)).toContain('group-hover:opacity-100')
    expect(screen.queryByRole('img', { name: 'Pinned to the top' })).toBeNull()
    expect(screen.queryByLabelText('Delete board Launch plan')).toBeNull()
  })

  test("an owner's board offers Pin, Rename, Move to project, Archive, then Delete", async () => {
    await openMenu({ editable: true, deletable: true, onTogglePin: vi.fn(), onStartRename: vi.fn(), projects: [], onMoveToProject: vi.fn(), onArchive: vi.fn(), onDelete: vi.fn() })
    expect(items()).toEqual(['Pin', 'Rename', 'Move to project', 'Archive', 'Delete'])
    // The divider sits right before the destructive row.
    const menu = screen.getByRole('menu')
    const delRow = screen.getByRole('menuitem', { name: /Delete/ })
    expect(delRow.previousElementSibling?.getAttribute('role')).toBe('separator')
    expect(menu).toBeTruthy()
  })

  test('a pinned board reads Unpin', async () => {
    await openMenu({ pinned: true, onTogglePin: vi.fn() })
    expect(items()).toEqual(['Unpin'])
  })

  test("someone else's workspace board offers only Pin", async () => {
    await openMenu({ onTogglePin: vi.fn(), onStartRename: vi.fn(), onArchive: vi.fn(), onDelete: vi.fn(), projects: [], onMoveToProject: vi.fn() })
    expect(items()).toEqual(['Pin'])
  })

  test('a shared board offers Pin, then Leave board', async () => {
    await openMenu({ leavable: true, onTogglePin: vi.fn(), onLeave: vi.fn() })
    expect(items()).toEqual(['Pin', 'Leave board'])
  })

  test('Archive archives this board and does not open it', async () => {
    const onArchive = vi.fn()
    const onSelect = vi.fn()
    const user = await openMenu({ deletable: true, onArchive, onSelect, onTogglePin: vi.fn() })
    await user.click(screen.getByRole('menuitem', { name: /Archive/ }))
    expect(onArchive).toHaveBeenCalledWith('b1')
    expect(onSelect).not.toHaveBeenCalled()
  })
})

describe('pins', () => {
  test('togglePin adds and removes, and persists in settings', () => {
    useSettingsStore.setState({ pins: [] })
    useSettingsStore.getState().togglePin('board', 'b1')
    expect(useSettingsStore.getState().pins).toEqual([{ kind: 'board', id: 'b1' }])
    useSettingsStore.getState().togglePin('board', 'b1')
    expect(useSettingsStore.getState().pins).toEqual([])
  })
})
