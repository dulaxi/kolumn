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

// claude.ai's Library (measured 2026-12-13).
describe('Chats list rows', () => {
  beforeEach(() => {
    const at = new Date(Date.now() - 2 * 3600e3).toISOString()
    useBoardStore.setState({ boards: { b1: { id: 'b1', name: 'Welcome' } } })
    useChatStore.setState({
      conversations: { c1: { id: 'c1', title: 'Plan the launch week', boardId: 'b1', created_at: at, updated_at: at } },
      messages: { c1: [] },
    })
  })

  test('are two lines under a day heading: the title, then where and when; no rule, no icon', () => {
    inRouter(<ChatListPage />)
    expect(screen.getByRole('heading', { level: 2, name: 'Today' })).toBeInTheDocument()
    const link = screen.getByRole('link', { name: 'Plan the launch week' })
    const row = link.parentElement.parentElement
    expect(row.className).toContain('h-16')
    expect(row.className).not.toContain('shadow-[inset')
    expect(screen.getByText('Welcome board · 2h ago').className).toContain('text-[var(--text-secondary)]')
    expect(row.querySelector('svg:not(button svg)')).toBeNull()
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

  test('with one workspace: one card, centred at a grid column\'s width (owner, 2026-12-14)', () => {
    useWorkspacesStore.setState({ workspaces: { w1: { id: 'w1', name: 'Northstar' } } })
    inRouter(<WorkspacePage />)
    const list = screen.getByText('Northstar').closest('ul')
    expect(list.className).not.toContain('sm:grid-cols-2')
    expect(list.className).toContain('sm:w-[calc(50%-6px)]')
    // The column it sits in centres its children, so the card centres.
    expect(list.parentElement.className).toContain('items-center')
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

// The collapsed rail: every row's Tooltip anchor is an inline-flex span that
// only stretches to the row's width as a flex item. The workspace switcher's
// sits inside its Menu, so the Menu must be a column too, or the row shrinks
// to its icon (36px, icon 1.5px off the column; owner, 2026-12-14).
describe('collapsed sidebar rail', () => {
  test("the workspace switcher's Menu is a flex column, like SidebarNav's", async () => {
    const { readFileSync } = await import('node:fs')
    const { resolve } = await import('node:path')
    const s = readFileSync(resolve(__dirname, '../components/layout/WorkspaceDropdown.jsx'), 'utf8')
    expect(s).toMatch(/panel=\{panel\}[\s\S]*?className="flex w-full flex-col"\s*>/)
  })
})
