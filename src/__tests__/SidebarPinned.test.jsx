import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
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

const pinnedSection = () => screen.getByLabelText('Hide Pinned').parentElement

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
    expect(screen.queryByLabelText('Hide Pinned')).toBeNull()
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
    expect(screen.queryByLabelText('Hide Pinned')).toBeNull()
  })

  it('the page of a pinned but archived project selects the Projects nav', () => {
    useProjectsStore.setState({ projects: { p1: { id: 'p1', name: 'Launch', archivedAt: 'x' } } })
    useSettingsStore.setState({ pins: [{ kind: 'project', id: 'p1' }] })
    renderAt('/projects/p1')
    expect(screen.getByRole('link', { name: 'Projects' })).toHaveAttribute('aria-current', 'page')
  })

  it('unpinning a project row removes it', () => {
    useSettingsStore.setState({ pins: [{ kind: 'project', id: 'p1' }] })
    renderAt('/chat')
    fireEvent.click(screen.getByLabelText('Unpin Launch'))
    expect(useSettingsStore.getState().pins).toEqual([])
  })
})
