import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SidebarNav from '../components/layout/SidebarNav'
import { useAuthStore } from '../store/authStore'
import { useAgentStore } from '../store/agentStore'
import { useBoardStore } from '../store/boardStore'

const renderNav = (collapsed = false) =>
  render(
    <MemoryRouter>
      <SidebarNav collapsed={collapsed} isDesktop={false} navigate={() => {}} closeMobileMenu={() => {}} />
    </MemoryRouter>,
  )

beforeEach(() => {
  useAuthStore.setState({ user: { id: 'u1' }, profile: { tier: 'free' } })
  useAgentStore.setState({ sessions: {} })
  useBoardStore.setState({
    boards: {
      ba: { id: 'ba', agent_session_id: 'a', archived_at: null },
      bb: { id: 'bb', agent_session_id: 'b', archived_at: null },
    },
  })
})

describe('SidebarNav Agents row', () => {
  it('reads Agents, links to /agents and is never dimmed for a free profile', () => {
    renderNav()
    const link = screen.getByRole('link', { name: 'Agents' })
    expect(link).toHaveAttribute('href', '/agents')
    expect(link.querySelector('.opacity-40')).toBeNull()
    expect(screen.queryByText('Upgrade')).toBeNull()
    expect(screen.queryByText('Builder')).toBeNull()
  })

  it('shows the needs-you total as a badge, and none at zero', () => {
    useAgentStore.setState({
      sessions: {
        a: { id: 'a', status: 'working', needs_you_count: 2, waiting_for: null },
        b: { id: 'b', status: 'working', needs_you_count: 0, waiting_for: 'Which db?' },
      },
    })
    renderNav()
    expect(screen.getByRole('link', { name: /^Agents\s*3$/ })).toBeTruthy()
  })

  it('counts only sessions the Agents page shows (one with no active board is left out)', () => {
    useAgentStore.setState({
      sessions: {
        a: { id: 'a', status: 'working', needs_you_count: 2, waiting_for: null },
        gone: { id: 'gone', status: 'working', needs_you_count: 0, waiting_for: 'Still there?' },
      },
    })
    renderNav()
    expect(screen.getByRole('link', { name: /^Agents\s*2$/ })).toBeTruthy()
  })

  it('collapsed, shows a honey dot (no number) and says the count in its name', () => {
    useAgentStore.setState({
      sessions: { a: { id: 'a', status: 'working', needs_you_count: 2, waiting_for: null } },
    })
    renderNav(true)
    const link = screen.getByRole('link', { name: 'Agents, 2 need you' })
    const dot = link.querySelector('span[aria-hidden="true"].rounded-full')
    expect(dot).not.toBeNull()
    expect(dot.className).toContain('bg-[var(--text-warning)]')
    expect(link.textContent).not.toContain('2')
  })

  it('collapsed with nothing waiting, no dot', () => {
    renderNav(true)
    const link = screen.getByRole('link', { name: 'Agents' })
    expect(link.querySelector('span[aria-hidden="true"].rounded-full')).toBeNull()
  })
})
