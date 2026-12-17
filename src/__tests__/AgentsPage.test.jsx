import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { render, screen, cleanup, act, waitFor } from '@testing-library/react'
import { format } from 'date-fns'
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

let stopStale, markStopped, fetchBoardCards, fetchBoardColumns, fetchSessionActivity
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
  fetchBoardCards = vi.fn()
  fetchBoardColumns = vi.fn()
  fetchSessionActivity = vi.fn(async () => 0)
  useBoardStore.setState({
    loading: false,
    boards: { b1: { id: 'b1', name: 'Launch board', agent_session_id: 's1', created_at: ago(500) } },
    columns: {},
    cards: {},
    _loadedBoardCards: new Set(),
    fetchBoardCards,
    fetchBoardColumns,
  })
  useProjectsStore.setState({ projects: {} })
  useAgentStore.setState({ sessions: {}, loaded: true, sessionsError: false, stopStale, markStopped, sessionActivity: {}, fetchSessionActivity })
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
    expect(screen.queryByRole('button', { name: 'Create key' })).toBeNull()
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

  it('with no agents yet, the page is the setup (no header button)', () => {
    renderPage()
    expect(screen.getByText('Connect Claude Code or Codex, and watch it plan and work on a board here.')).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Create a key' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Create key' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Connect an agent' })).toBeNull()
  })

  it('a failed load with nothing to show says so, and Try again refetches', () => {
    const fetchSessions = vi.fn()
    useAgentStore.setState({ sessionsError: true, fetchSessions })
    renderPage()
    expect(screen.getByText('Couldn’t load your agent sessions.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Create key' })).toBeNull()
    act(() => screen.getByRole('button', { name: 'Try again' }).click())
    expect(fetchSessions).toHaveBeenCalled()
  })

  it('Search filters by title, tool or place, and says when nothing matches', async () => {
    vi.useRealTimers()
    useBoardStore.setState({
      boards: {
        b1: { id: 'b1', name: 'Launch board', agent_session_id: 's1', created_at: ago(500) },
        b2: { id: 'b2', name: 'Docs', agent_session_id: 's2', created_at: ago(500) },
      },
    })
    useAgentStore.setState({
      sessions: {
        s1: session({ id: 's1', title: 'Fix login' }),
        s2: session({ id: 's2', title: 'Write guide', tool: 'codex' }),
      },
    })
    renderPage()
    const toggle = screen.getByRole('button', { name: 'Search agents' })
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    const field = screen.getByRole('textbox', { name: 'Search agents field' })
    await userEvent.type(field, 'docs')
    expect(screen.queryByText('Fix login')).toBeNull()
    expect(screen.getByText('Write guide')).toBeTruthy()
    await userEvent.clear(field)
    await userEvent.type(field, 'zzz')
    expect(screen.getByText('No matching sessions')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Create key' })).toBeNull()
    await userEvent.keyboard('{Escape}')
    expect(screen.getByText('Fix login')).toBeTruthy()
  })

  it('with agents listed, Connect an agent opens /agents/connect', async () => {
    useAgentStore.setState({ sessions: { s1: session({ id: 's1', title: 'Fix login' }) } })
    renderPage()
    expect(screen.queryByRole('button', { name: 'Create key' })).toBeNull()
    act(() => screen.getByRole('button', { name: 'Connect an agent' }).click())
    expect(screen.getByTestId('loc').textContent).toBe('/agents/connect')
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

  describe('a session that needs attention opens up (SV3)', () => {
    // One paused session on board b1: four cards, two in the done column,
    // one flagged for you; the board's cards are already in the store.
    const seedPaused = (over = {}) => {
      useBoardStore.setState({
        columns: {
          doing: { id: 'doing', board_id: 'b1', title: 'In progress', agent_role: 'doing' },
          done: { id: 'done', board_id: 'b1', title: 'Done', agent_role: 'done' },
        },
        cards: {
          c1: { id: 'c1', board_id: 'b1', column_id: 'doing', title: 'Fix checkout bug', agent_needs_you: 'Use Stripe or keep PayPal?', agent_needs_you_kind: 'question', agent_work_seconds: 600, updated_at: ago(30) },
          c2: { id: 'c2', board_id: 'b1', column_id: 'doing', title: 'Sketch the new hero', agent_work_seconds: 600, updated_at: ago(20) },
          c3: { id: 'c3', board_id: 'b1', column_id: 'done', title: 'Add pricing tests', agent_work_seconds: 600, updated_at: ago(40) },
          c4: { id: 'c4', board_id: 'b1', column_id: 'done', title: 'Audit the page', agent_work_seconds: 240, updated_at: ago(50) },
        },
        _loadedBoardCards: new Set(['b1']),
      })
      useAgentStore.setState({
        sessions: {
          s1: session({ id: 's1', title: 'Landing page redesign', status: 'paused', resumes_at: new Date(NOW + 3 * 3600000).toISOString(), status_reason: 'Usage limit', started_at: ago(51), ...over }),
        },
      })
    }

    it('a paused session shows cards done as a progress bar', () => {
      seedPaused()
      renderPage()
      const bar = screen.getByRole('progressbar', { name: 'Cards done' })
      expect(bar).toHaveAttribute('aria-valuenow', '2')
      expect(bar).toHaveAttribute('aria-valuemax', '4')
      expect(screen.getByText('2 of 4 cards done')).toBeTruthy()
    })

    it('a working session stays one line', () => {
      useAgentStore.setState({ sessions: { s1: session({ id: 's1', title: 'Busy' }) } })
      renderPage()
      expect(screen.queryByRole('progressbar')).toBeNull()
      expect(fetchSessionActivity).not.toHaveBeenCalled()
    })

    // The row's detail line (ChatRow's truncating span), by its whole text.
    const line = (text) => screen.getByText((_, el) => el?.textContent === text && el.tagName === 'SPAN' && el.classList.contains('text-footnote'))
    const resumes = () => format(new Date(NOW + 3 * 3600000), 'h:mm aaa')

    it('the status line says why it paused, then when it resumes, after a secondary pause glyph', () => {
      seedPaused()
      renderPage()
      const el = line(`Claude Code · Usage limit · resumes ${resumes()} · Launch board`)
      expect(el.querySelector('svg').getAttribute('class')).toContain('text-[var(--text-secondary)]')
    })

    it('with no reason it says Paused', () => {
      seedPaused({ status_reason: null })
      renderPage()
      expect(line(`Claude Code · Paused · resumes ${resumes()} · Launch board`)).toBeTruthy()
    })

    it('an unreadable resume time is left out', () => {
      seedPaused({ resumes_at: 'soon' })
      renderPage()
      expect(line('Claude Code · Usage limit · Launch board')).toBeTruthy()
    })

    it('a paused session keeps the pause in its line when a card needs you, and stays under Needs you', () => {
      seedPaused({ needs_you_count: 1, status_reason: 'Paused by a usage limit' })
      renderPage()
      const el = line(`Claude Code · Paused by a usage limit · resumes ${resumes()} · Launch board`)
      expect(el.querySelector('svg')).not.toBeNull()
      expect(screen.queryByText(/1 card needs you/)).toBeNull()
      expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Needs you'])
      // The card that needs you is still shown in the opened row.
      expect(screen.getByRole('button', { name: /Fix checkout bug needs you/ })).toBeTruthy()
    })

    it("a reason's own full stop never sits before the resume time", () => {
      seedPaused({ needs_you_count: 1, status_reason: 'Paused by a usage limit.' })
      renderPage()
      expect(line(`Claude Code · Paused by a usage limit · resumes ${resumes()} · Launch board`)).toBeTruthy()
    })

    it('too narrow, a paused line cuts its reason, never when it resumes or the board', () => {
      seedPaused()
      renderPage()
      const reason = screen.getByText('Usage limit')
      expect(reason.className).toContain('truncate')
      const tail = reason.nextElementSibling
      expect(tail.textContent).toBe(` · resumes ${resumes()} · Launch board`)
      expect(tail.className).toContain('shrink-0')
    })

    it('an error session opens up and says why', () => {
      seedPaused({ status: 'error', resumes_at: null, status_reason: 'Build server down' })
      renderPage()
      expect(screen.getByText((_, el) => el?.textContent === 'Claude Code · Error · Build server down · Launch board' && el.tagName === 'SPAN')).toBeTruthy()
      expect(screen.getByRole('progressbar', { name: 'Cards done' })).toBeTruthy()
    })

    it('a session with a failed card opens up even while working', () => {
      seedPaused({ status: 'working', resumes_at: null, status_reason: null, failed_count: 1 })
      renderPage()
      expect(screen.getByRole('progressbar', { name: 'Cards done' })).toBeTruthy()
    })

    it('a stopped session stays one line, failed cards or not', () => {
      seedPaused({ status: 'stopped', failed_count: 1, ended_at: ago(5) })
      renderPage()
      expect(screen.queryByRole('progressbar')).toBeNull()
    })

    it('the card that needs you opens its board with the card', async () => {
      seedPaused({ needs_you_count: 1 })
      const opened = vi.fn()
      window.addEventListener('kolumn:open-card', opened)
      renderPage()
      const row = screen.getByRole('button', { name: /Fix checkout bug needs you/ })
      expect(row).toHaveTextContent('Use Stripe or keep PayPal?')
      await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(row)
      expect(screen.getByTestId('loc').textContent).toBe('/boards?board=b1')
      expect(useBoardStore.getState().activeBoardId).toBe('b1')
      await waitFor(() => expect(opened).toHaveBeenCalled())
      expect(opened.mock.calls[0][0].detail).toEqual({ cardId: 'c1' })
      window.removeEventListener('kolumn:open-card', opened)
    })

    it('the card that needs you carries when it asked', () => {
      seedPaused()
      useAgentStore.setState({
        sessionActivity: {
          s1: [
            { id: 'a2', card_id: 'c1', action: 'asked', meta: { text: 'Use Stripe or keep PayPal?' }, created_at: ago(35) },
            { id: 'a1', card_id: 'c1', action: 'asked', meta: { text: 'Older' }, created_at: ago(45) },
          ],
        },
      })
      renderPage()
      expect(screen.getByRole('button', { name: /Fix checkout bug needs you/ }))
        .toHaveTextContent(`Use Stripe or keep PayPal? · ${format(new Date(NOW - 35 * 60000), 'HH:mm')}`)
    })

    it('with no asked row loaded, the needs-you line has no time', () => {
      seedPaused()
      renderPage()
      expect(screen.getByRole('button', { name: /Fix checkout bug needs you/ })).toHaveTextContent(/Use Stripe or keep PayPal\?$/)
    })

    it('a failed card outranks one that needs you', () => {
      seedPaused()
      useBoardStore.setState((s) => ({ cards: { ...s.cards, c2: { ...s.cards.c2, agent_failed: 'Build broke' } } }))
      renderPage()
      expect(screen.getByRole('button', { name: /Sketch the new hero failed/ })).toHaveTextContent('Build broke')
      expect(screen.queryByRole('button', { name: /Fix checkout bug/ })).toBeNull()
    })

    it('shows the last thing the agent did', () => {
      seedPaused()
      useAgentStore.setState({
        sessionActivity: {
          s1: [
            { id: 'a2', card_id: 'c2', action: 'renamed', created_at: ago(5) },
            { id: 'a1', card_id: 'c2', action: 'files', meta: { new_paths: ['src/Hero.jsx'] }, created_at: ago(10) },
          ],
        },
      })
      renderPage()
      expect(fetchSessionActivity).toHaveBeenCalledWith('s1')
      const last = screen.getByText((_, el) => el?.textContent === 'Last: edited Hero.jsx' && el.tagName === 'SPAN')
      expect(last.querySelector('code').textContent).toBe('Hero.jsx')
      // Since it started (51 min ago) to its last write (1 min ago), not the
      // cards' 34 min of work added up.
      expect(screen.getByText(`Sketch the new hero · ${format(new Date(NOW - 10 * 60000), 'HH:mm')} · 50 min so far`)).toBeTruthy()
    })

    it('loads the board when its cards are not in the store yet', () => {
      seedPaused()
      useBoardStore.setState({ cards: {}, columns: {}, _loadedBoardCards: new Set() })
      renderPage()
      expect(fetchBoardCards).toHaveBeenCalledWith('b1')
      expect(fetchBoardColumns).toHaveBeenCalledWith('b1')
      // Nothing to count yet: no "0 of 0".
      expect(screen.queryByRole('progressbar')).toBeNull()
    })

    it('does not refetch a board already loaded', () => {
      seedPaused()
      renderPage()
      expect(fetchBoardCards).not.toHaveBeenCalled()
      expect(fetchBoardColumns).not.toHaveBeenCalled()
    })

    it('the title still opens the board', () => {
      seedPaused()
      renderPage()
      expect(screen.getByRole('link', { name: 'Landing page redesign' })).toHaveAttribute('href', '/boards?board=b1')
    })
  })
})
