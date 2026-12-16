import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { render, screen, cleanup, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'
import AgentsPage from '../pages/AgentsPage'
import { HeaderSlotProvider } from '../components/layout/headerSlot'
import { useAgentStore } from '../store/agentStore'
import { useBoardStore } from '../store/boardStore'
import { useProjectsStore } from '../store/projectsStore'

vi.mock('../lib/env', () => ({ env: { supabaseUrl: 'https://x.supabase.co', supabaseAnonKey: 'anon' } }))

const NOW = Date.parse('2026-12-15T12:00:00Z')
const ago = (min) => new Date(NOW - min * 60000).toISOString()
const session = (o) => ({ id: 's', tool: 'claude-code', title: 'T', status: 'working', now_doing: null, waiting_for: null, needs_you_count: 0, project_id: null, updated_at: ago(1), ended_at: null, ...o })

let stopStale, markStopped
const Where = () => <span data-testid="loc">{useLocation().pathname + useLocation().search}</span>
const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/agents']}>
      <HeaderSlotProvider>
        <Routes>
          <Route path="/agents" element={<AgentsPage />} />
          <Route path="*" element={<Where />} />
        </Routes>
      </HeaderSlotProvider>
    </MemoryRouter>,
  )

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  stopStale = vi.fn()
  markStopped = vi.fn()
  useBoardStore.setState({ loading: false, boards: { b1: { id: 'b1', name: 'Launch board', agent_session_id: 's1', created_at: ago(500) } } })
  useProjectsStore.setState({ projects: {} })
  useAgentStore.setState({ sessions: {}, loaded: true, stopStale, markStopped })
})
afterEach(() => { vi.useRealTimers(); cleanup() })

describe('AgentsPage', () => {
  it('stops stale sessions on mount', () => {
    renderPage()
    expect(stopStale).toHaveBeenCalledWith(NOW)
  })

  it('stops stale sessions once they have loaded (a hard load lands here first)', () => {
    useAgentStore.setState({ loaded: false })
    renderPage()
    expect(stopStale).not.toHaveBeenCalled()
    act(() => { useAgentStore.setState({ loaded: true }) })
    expect(stopStale).toHaveBeenCalledTimes(1)
    expect(stopStale).toHaveBeenCalledWith(NOW)
  })

  it('shows the skeleton, not the empty state, while boards are still loading', () => {
    useBoardStore.setState({ loading: true, boards: {} })
    useAgentStore.setState({ sessions: { s1: session({ id: 's1' }) } })
    renderPage()
    expect(screen.getByTestId('agents-skeleton')).toBeTruthy()
    expect(screen.queryByText('Watch your agents work')).toBeNull()
  })

  it('a working row turns quiet while you watch', () => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
    useAgentStore.setState({ sessions: { s1: session({ id: 's1', updated_at: ago(9) }) } })
    renderPage()
    expect(screen.getByText('Claude Code · Working · Launch board')).toBeTruthy()
    act(() => { vi.advanceTimersByTime(120000) })
    expect(screen.getByText('Claude Code · Quiet for 11 min · Launch board')).toBeTruthy()
  })

  it('a done session with flagged cards offers no Mark as stopped', () => {
    useAgentStore.setState({ sessions: { s1: session({ id: 's1', title: 'Ended', status: 'done', needs_you_count: 1 }) } })
    renderPage()
    expect(screen.getByText('Claude Code · 1 card needs you · Launch board')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'More options for Ended' })).toBeNull()
  })

  it('shows the empty state with a Connect an agent action', () => {
    renderPage()
    expect(screen.getByText('Watch your agents work')).toBeTruthy()
    expect(screen.getByText('Connect Claude Code or Codex, then ask it to track its work in Kolumn.')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Connect an agent' }).length).toBe(2)
  })

  it('groups sessions and writes tool · status · place', () => {
    useBoardStore.setState({
      boards: {
        b1: { id: 'b1', name: 'Launch board', agent_session_id: 's1', created_at: ago(500) },
        b2: { id: 'b2', name: 'Docs', agent_session_id: 's2', created_at: ago(500) },
        b3: { id: 'b3', name: 'Old', agent_session_id: 's3', created_at: ago(500) },
        b4: { id: 'b4', name: 'Quiet board', agent_session_id: 's4', created_at: ago(500) },
      },
    })
    useAgentStore.setState({
      sessions: {
        s1: session({ id: 's1', title: 'Ship it', waiting_for: 'Which database?' }),
        s2: session({ id: 's2', title: 'Write docs', tool: 'codex', now_doing: 'Editing the intro' }),
        s3: session({ id: 's3', title: 'Old run', status: 'done', updated_at: ago(120), ended_at: ago(120) }),
        s4: session({ id: 's4', title: 'Slow', updated_at: ago(14) }),
      },
    })
    renderPage()
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Needs you', 'Working', 'Finished'])
    expect(screen.getByText('Claude Code · Which database? · Launch board')).toBeTruthy()
    expect(screen.getByText('Codex · Editing the intro · Docs')).toBeTruthy()
    expect(screen.getByText('Claude Code · Done 2h ago · Old')).toBeTruthy()
    expect(screen.getByText('Claude Code · Quiet for 14 min · Quiet board')).toBeTruthy()
  })

  it('status line follows the state, not now_doing', () => {
    useBoardStore.setState({
      boards: Object.fromEntries(['a', 'b', 'c', 'd'].map((k) => [k, { id: k, name: k, agent_session_id: k, created_at: ago(500) }])),
    })
    useAgentStore.setState({
      sessions: {
        a: session({ id: 'a', title: 'A', status: 'stopped', now_doing: 'Reading the brief', ended_at: ago(30), updated_at: ago(30) }),
        b: session({ id: 'b', title: 'B', needs_you_count: 1, now_doing: 'Reading the brief' }),
        c: session({ id: 'c', title: 'C', needs_you_count: 3, now_doing: 'x' }),
        d: session({ id: 'd', title: 'D' }),
      },
    })
    renderPage()
    expect(screen.getByText('Claude Code · Stopped 30 min ago · a')).toBeTruthy()
    expect(screen.getByText('Claude Code · 1 card needs you · b')).toBeTruthy()
    expect(screen.getByText('Claude Code · 3 cards need you · c')).toBeTruthy()
    expect(screen.getByText('Claude Code · Working · d')).toBeTruthy()
  })

  it('a row links to the session board', async () => {
    useAgentStore.setState({ sessions: { s1: session({ id: 's1', title: 'Ship it' }) } })
    renderPage()
    expect(screen.getByRole('link', { name: 'Ship it' })).toHaveAttribute('href', '/boards?board=b1')
  })

  it('the menu offers Mark as stopped for a live session only', async () => {
    useBoardStore.setState({
      boards: {
        b1: { id: 'b1', name: 'A', agent_session_id: 's1', created_at: ago(5) },
        b2: { id: 'b2', name: 'B', agent_session_id: 's2', created_at: ago(5) },
      },
    })
    useAgentStore.setState({
      sessions: {
        s1: session({ id: 's1', title: 'Live' }),
        s2: session({ id: 's2', title: 'Finished', status: 'done' }),
      },
    })
    renderPage()
    expect(screen.queryByRole('button', { name: 'More options for Finished' })).toBeNull()
    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(screen.getByRole('button', { name: 'More options for Live' }))
    const item = await screen.findByRole('menuitem', { name: 'Mark as stopped' })
    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(item)
    expect(markStopped).toHaveBeenCalledWith('s1')
  })
})
