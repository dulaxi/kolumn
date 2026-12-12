import { describe, test, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../lib/supabase', () => {
  const { createMockSupabase } = require('./mocks/supabase')
  return { supabase: createMockSupabase() }
})
vi.mock('../utils/logger', () => ({ logError: vi.fn() }))

import ChatListPage from '../pages/ChatListPage'
import WorkspacePage from '../pages/WorkspacePage'
import { useChatStore } from '../store/chatStore'
import { useWorkspacesStore } from '../store/workspacesStore'
import { useBoardStore } from '../store/boardStore'

const inRouter = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>)

// claude.ai's Recents and Projects pages (measured 2026-12-09).
describe('Chats list rows', () => {
  beforeEach(() => {
    const at = new Date(Date.now() - 2 * 3600e3).toISOString()
    useChatStore.setState({
      conversations: { c1: { id: 'c1', title: 'Plan the launch week', created_at: at, updated_at: at } },
      messages: { c1: [] },
    })
  })

  test('are one hairlined line: title, then the date, no icon', () => {
    inRouter(<ChatListPage />)
    const title = screen.getByText('Plan the launch week')
    const row = title.parentElement
    expect(row.className).toContain('h-[53px]')
    expect(row.className).toContain('shadow-[inset_0_-1px_0_var(--border-default)]')
    expect(row.querySelector('svg:not(button svg)')).toBeNull()
    const date = screen.getByText(/hours ago/)
    expect(date.parentElement).toBe(row)
    expect(date.className).toContain('text-[var(--text-secondary)]')
  })
})

describe('Workspaces page', () => {
  beforeEach(() => {
    useBoardStore.setState({ boards: {} })
    useWorkspacesStore.setState({ activeWorkspaceId: null, invitations: [] })
  })

  test('with workspaces: Klay and the title lead, cards in a grid below (M2)', () => {
    useWorkspacesStore.setState({
      workspaces: {
        w1: { id: 'w1', name: 'Northstar' },
        w2: { id: 'w2', name: 'Design team' },
      },
    })
    inRouter(<WorkspacePage />)
    expect(screen.getByRole('img', { name: /klay/i })).toBeInTheDocument()
    expect(screen.getByText('Your workspaces')).toBeInTheDocument()
    const card = screen.getByText('Northstar').closest('button')
    expect(card.className).toContain('h-16')
    expect(card.className).toContain('rounded-xl')
    expect(card.closest('ul').className).toContain('sm:grid-cols-2')
    // Hero + grid centre as one block: the hero drops EmptyState's 64px
    // top and bottom (cn() lets the caller's py-0 replace its py-16).
    const hero = screen.getByText('Your workspaces').parentElement
    expect(hero.className).toMatch(/\bpy-0\b/)
    expect(hero.className).not.toMatch(/\bpy-16\b/)
    expect(screen.getByText('Design team')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'New workspace' })).toBeInTheDocument()
  })

  test('with none: Klay, the create button and no grid', () => {
    useWorkspacesStore.setState({ workspaces: {} })
    inRouter(<WorkspacePage />)
    expect(screen.getByRole('img', { name: /klay/i })).toBeInTheDocument()
    expect(screen.getByText('Your workspaces')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'New workspace' })).toBeInTheDocument()
    expect(screen.queryByRole('list')).toBeNull()
  })
})
