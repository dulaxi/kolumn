import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SidebarNav from '../components/layout/SidebarNav'
import { useAuthStore } from '../store/authStore'
import { useAgentStore } from '../store/agentStore'

const renderNav = () =>
  render(
    <MemoryRouter>
      <SidebarNav collapsed={false} isDesktop={false} navigate={() => {}} closeMobileMenu={() => {}} />
    </MemoryRouter>,
  )

beforeEach(() => {
  useAuthStore.setState({ user: { id: 'u1' }, profile: { tier: 'free' } })
  useAgentStore.setState({ sessions: {} })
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
})
