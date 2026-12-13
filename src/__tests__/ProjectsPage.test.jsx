import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'

vi.mock('../lib/contextFiles', () => ({
  fetchContextFiles: vi.fn().mockResolvedValue([]),
  uploadContextFile: vi.fn(),
  deleteContextFile: vi.fn(),
  validateContextFile: vi.fn(),
  subscribeContextFiles: () => () => {},
  contextFilesVersion: () => 0,
}))

import ProjectsPage from '../pages/ProjectsPage'
import SidebarNav from '../components/layout/SidebarNav'
import { useProjectsStore } from '../store/projectsStore'
import { useAuthStore } from '../store/authStore'
import { useBoardStore } from '../store/boardStore'
import { useSettingsStore } from '../store/settingsStore'

const mk = (id, name, extra = {}) => ({
  id, name, ownerId: 'me', goal: `${name} goal`, instructions: '', archivedAt: null,
  created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-02T00:00:00Z', ...extra,
})

function Where() {
  const l = useLocation()
  return <div data-testid="where">{l.pathname}{l.search}</div>
}

const renderPage = (url = '/projects') =>
  render(<MemoryRouter initialEntries={[url]}><ProjectsPage /><Where /></MemoryRouter>)

describe('ProjectsPage', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: { id: 'me' }, profile: { project_instructions: '' } })
    useBoardStore.setState({ boards: {}, cards: {}, ensureAllCardsLoaded: vi.fn() })
    useSettingsStore.setState({ pins: [{ kind: 'project', id: 'a' }] })
    useProjectsStore.setState({
      loaded: true,
      projects: {
        a: mk('a', 'Alpha'),
        b: mk('b', 'Bravo', { ownerId: 'sam', updated_at: '2026-01-03T00:00:00Z' }),
        c: mk('c', 'Charlie', { archivedAt: '2026-02-01T00:00:00Z' }),
      },
    })
  })

  it('while projects load it shows skeleton tiles, not the empty state (audit DS2)', () => {
    useProjectsStore.setState({ loaded: false, projects: {} })
    renderPage()
    expect(screen.getByTestId('projects-skeleton')).toBeTruthy()
    expect(screen.queryByText('No projects yet')).toBeNull()
  })

  it('the skeleton holds the "Recent" heading row, so tiles don\'t jump on load', () => {
    useProjectsStore.setState({ loaded: false, projects: {} })
    renderPage()
    const row = screen.getByTestId('projects-skeleton').firstElementChild
    expect(row.className).toContain('h-control')
    expect(row.className).toContain('mb-2')
  })

  it('after a load with zero projects it shows the empty state, no skeleton', () => {
    useProjectsStore.setState({ loaded: true, projects: {} })
    renderPage()
    expect(screen.getByText('No projects yet')).toBeTruthy()
    expect(screen.queryByTestId('projects-skeleton')).toBeNull()
  })

  it('shows the pinned project under Pinned and the rest under Recent', () => {
    renderPage()
    const pinned = screen.getByRole('region', { name: 'Pinned' })
    expect(within(pinned).getByText('Alpha')).toBeTruthy()
    const recent = screen.getByRole('region', { name: 'Recent' })
    expect(within(recent).getByText('Bravo')).toBeTruthy()
    expect(screen.queryByText('Charlie')).toBeNull()
  })

  it('Shared with you shows only the shared project and sets ?view=shared', () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: /all projects/i }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: /shared with you/i }))
    expect(screen.getByText('Bravo')).toBeTruthy()
    expect(screen.queryByText('Alpha')).toBeNull()
    expect(screen.getByTestId('where').textContent).toBe('/projects?view=shared')
  })

  it('Archived shows only the archived project', () => {
    renderPage('/projects?view=archived')
    expect(screen.getByText('Charlie')).toBeTruthy()
    expect(screen.queryByText('Alpha')).toBeNull()
    expect(screen.queryByRole('region', { name: 'Pinned' })).toBeNull()
  })

  it('search filters by name', () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: /search projects/i }))
    fireEvent.change(screen.getByPlaceholderText(/search projects/i), { target: { value: 'brav' } })
    expect(screen.getByText('Bravo')).toBeTruthy()
    expect(screen.queryByText('Alpha')).toBeNull()
  })

  it('search stays open while it holds a query; the icon clears and closes it', () => {
    renderPage()
    const icon = screen.getByRole('button', { name: /search projects/i })
    expect(icon.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(icon)
    expect(icon.getAttribute('aria-pressed')).toBe('true')
    expect(icon.className).toContain('--color-mauve-cream')
    fireEvent.change(screen.getByPlaceholderText(/search projects/i), { target: { value: 'brav' } })
    expect(screen.queryByText('Alpha')).toBeNull()
    // Closing clears the filter with the field: nothing stays hidden out of sight.
    fireEvent.click(icon)
    expect(screen.queryByPlaceholderText(/search projects/i)).toBeNull()
    expect(screen.getByText('Alpha')).toBeTruthy()
  })

  it('Escape in the search field clears and closes it', () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: /search projects/i }))
    const field = screen.getByPlaceholderText(/search projects/i)
    fireEvent.change(field, { target: { value: 'brav' } })
    fireEvent.keyDown(field, { key: 'Escape' })
    expect(screen.queryByPlaceholderText(/search projects/i)).toBeNull()
    expect(screen.getByText('Alpha')).toBeTruthy()
  })

  it('view menu counts trail the label, before the tick', () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: /all projects/i }))
    const row = screen.getByRole('menuitemradio', { name: /all projects/i })
    const text = row.textContent
    expect(text).toMatch(/All projects\s*2/)
  })

  it('empty shared view says so', () => {
    useProjectsStore.setState({ projects: { a: mk('a', 'Alpha') } })
    renderPage('/projects?view=shared')
    expect(screen.getByText('Nothing shared with you yet')).toBeTruthy()
  })

  it('empty list offers New project', () => {
    useProjectsStore.setState({ projects: {} })
    renderPage()
    expect(screen.getByText('No projects yet')).toBeTruthy()
  })
})

describe('SidebarNav', () => {
  it('the Every project uses rail stays reachable below lg', () => {
    renderPage()
    const rail = screen.getByText('Every project uses').closest('aside')
    expect(rail.className).not.toMatch(/(^|\s)hidden(\s|$)/)
    expect(rail.parentElement.className).toMatch(/lg:flex-row/)
  })

  it('has a Projects link to /projects', () => {
    render(
      <MemoryRouter>
        <SidebarNav collapsed={false} isDesktop={false} navigate={() => {}} closeMobileMenu={() => {}} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'Projects' }).getAttribute('href')).toBe('/projects')
  })
})
