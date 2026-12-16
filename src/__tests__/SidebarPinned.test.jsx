import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Sidebar from '../components/layout/Sidebar'
import { useSettingsStore } from '../store/settingsStore'
import { useProjectsStore } from '../store/projectsStore'
import { useBoardStore } from '../store/boardStore'
import { useAuthStore } from '../store/authStore'

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Sidebar />
    </MemoryRouter>,
  )

// The section's toggle is a real button named for the section; its heading
// row's parent is the section.
const pinnedSection = () => screen.getByRole('button', { name: 'Pinned', expanded: true }).parentElement.parentElement

beforeEach(() => {
  useAuthStore.setState({ user: { id: 'u1' }, profile: { tier: 'pro' } })
  useProjectsStore.setState({
    projects: { p1: { id: 'p1', name: 'Launch', archivedAt: null }, p2: { id: 'p2', name: 'Other', archivedAt: null } },
  })
  useBoardStore.setState({
    boards: { b1: { id: 'b1', name: 'Calendar', icon: 'kanban', owner_id: 'u1', workspace_id: null } },
    activeBoardId: null,
  })
  useSettingsStore.setState({ pins: [], sidebarCollapsed: false })
})

describe('Sidebar Pinned section', () => {
  it('is hidden with no pins', () => {
    renderAt('/chat')
    expect(screen.queryByRole('button', { name: 'Pinned' })).toBeNull()
  })

  it('lists a pinned project and a pinned board in pin order', () => {
    useSettingsStore.setState({ pins: [{ kind: 'board', id: 'b1' }, { kind: 'project', id: 'p1' }] })
    renderAt('/chat')
    const rows = within(pinnedSection()).getAllByTestId('pinned-row')
    expect(rows.map((r) => r.textContent)).toEqual(['Calendar', 'Launch'])
  })

  it('on a pinned project page the pin is mauve-cream and Projects nav is not current', () => {
    useSettingsStore.setState({ pins: [{ kind: 'project', id: 'p1' }] })
    renderAt('/projects/p1')
    const row = within(pinnedSection()).getByTestId('pinned-row')
    expect(row.className).toContain('--color-mauve-cream')
    expect(screen.getByRole('link', { name: 'Projects' })).not.toHaveAttribute('aria-current')
  })

  it('an unpinned project page keeps the Projects nav current', () => {
    useSettingsStore.setState({ pins: [{ kind: 'project', id: 'p1' }] })
    renderAt('/projects/p2')
    expect(screen.getByRole('link', { name: 'Projects' })).toHaveAttribute('aria-current', 'page')
  })

  it('hides archived projects', () => {
    useProjectsStore.setState({ projects: { p1: { id: 'p1', name: 'Launch', archivedAt: 'x' } } })
    useSettingsStore.setState({ pins: [{ kind: 'project', id: 'p1' }] })
    renderAt('/chat')
    expect(screen.queryByRole('button', { name: 'Pinned' })).toBeNull()
  })

  it('the page of a pinned but archived project selects the Projects nav', () => {
    useProjectsStore.setState({ projects: { p1: { id: 'p1', name: 'Launch', archivedAt: 'x' } } })
    useSettingsStore.setState({ pins: [{ kind: 'project', id: 'p1' }] })
    renderAt('/projects/p1')
    expect(screen.getByRole('link', { name: 'Projects' })).toHaveAttribute('aria-current', 'page')
  })

  it('a pinned project row is a real link: Tab reaches it, it points at the project', () => {
    useSettingsStore.setState({ pins: [{ kind: 'project', id: 'p1' }] })
    renderAt('/chat')
    const row = within(pinnedSection()).getByTestId('pinned-row')
    expect(row.tagName).toBe('A')
    expect(row.getAttribute('href')).toBe('/projects/p1')
    row.focus()
    expect(document.activeElement).toBe(row)
  })

  it('the ⋯ inside the project link does not navigate', () => {
    useSettingsStore.setState({ pins: [{ kind: 'project', id: 'p1' }] })
    renderAt('/chat')
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    screen.getByRole('button', { name: 'More options for Launch' }).dispatchEvent(click)
    expect(click.defaultPrevented).toBe(true)
  })

  it('a pinned board shows under Pinned only, not again under Boards', () => {
    useBoardStore.setState({
      boards: {
        b1: { id: 'b1', name: 'Calendar', icon: 'kanban', owner_id: 'u1', workspace_id: null },
        b2: { id: 'b2', name: 'Roadmap', icon: 'kanban', owner_id: 'u1', workspace_id: null },
      },
    })
    useSettingsStore.setState({ pins: [{ kind: 'board', id: 'b1' }] })
    renderAt('/chat')
    expect(screen.getAllByRole('button', { name: 'Calendar' })).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: 'Roadmap' })).toHaveLength(1)
    expect(screen.queryByText('All pinned')).toBeNull()
  })

  it('a section whose every board is pinned says "All pinned"', () => {
    useBoardStore.setState({ loading: false })
    useSettingsStore.setState({ pins: [{ kind: 'board', id: 'b1' }] })
    renderAt('/chat')
    expect(screen.getAllByRole('button', { name: 'Calendar' })).toHaveLength(1)
    expect(screen.getByText('All pinned')).toBeTruthy()
  })

  it('the board list menu offers Sort by and no Show filter', async () => {
    const { default: userEvent } = await import('@testing-library/user-event')
    renderAt('/chat')
    await userEvent.click(screen.getAllByRole('button', { name: 'Sort boards' })[0])
    expect(screen.getByRole('menuitem', { name: /Sort by/ })).toBeTruthy()
    expect(screen.queryByRole('menuitem', { name: /Show/ })).toBeNull()
  })

  it('unpinning a project row from its menu removes it', async () => {
    const { default: userEvent } = await import('@testing-library/user-event')
    useSettingsStore.setState({ pins: [{ kind: 'project', id: 'p1' }] })
    renderAt('/chat')
    await userEvent.click(screen.getByRole('button', { name: 'More options for Launch' }))
    await userEvent.click(screen.getByRole('menuitem', { name: /Unpin/ }))
    expect(useSettingsStore.getState().pins).toEqual([])
  })
})

// Audit A26/A27: a section heading is a real toggle button named for the
// section, with aria-expanded carrying the state; the plus and menu are its
// siblings, not children of a role="button".
describe('Sidebar section heading', () => {
  it('toggles from the keyboard and names itself by section', async () => {
    const { default: userEvent } = await import('@testing-library/user-event')
    useSettingsStore.setState({ pins: [{ kind: 'board', id: 'b1' }] })
    renderAt('/chat')
    const toggle = screen.getByRole('button', { name: 'Pinned' })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    toggle.focus()
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: 'Pinned' })).toHaveAttribute('aria-expanded', 'false')
  })

  it('keeps the plus button outside the toggle', () => {
    renderAt('/chat')
    const toggle = screen.getByRole('button', { name: 'Boards' })
    const plus = screen.getByRole('button', { name: 'New board' })
    expect(toggle.contains(plus)).toBe(false)
    expect(toggle.closest('[role="button"]')).toBeNull()
  })
})

// Audit A22: a confirmed board delete hands focus to the next board row,
// not <body>.
describe('Sidebar board delete focus', () => {
  it('focuses the next board after confirming', async () => {
    const { default: userEvent } = await import('@testing-library/user-event')
    const { act } = await import('@testing-library/react')
    useBoardStore.setState({
      boards: {
        b1: { id: 'b1', name: 'Alpha', icon: 'kanban', owner_id: 'u1', workspace_id: null },
        b2: { id: 'b2', name: 'Beta', icon: 'kanban', owner_id: 'u1', workspace_id: null },
      },
      deleteBoard: (id) => useBoardStore.setState((s) => {
        const boards = { ...s.boards }
        delete boards[id]
        return { boards }
      }),
    })
    useSettingsStore.setState({ boardSort: 'name' })
    renderAt('/chat')
    await userEvent.click(screen.getByRole('button', { name: 'More options for Alpha' }))
    await userEvent.click(screen.getByRole('menuitem', { name: /Delete/ }))
    await userEvent.keyboard('{Enter}') // the dialog's Delete has focus
    await act(() => new Promise((r) => requestAnimationFrame(r)))
    expect(screen.queryByRole('button', { name: 'Alpha' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Beta' })).toHaveFocus()
  })
})
