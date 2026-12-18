// The session panel opened from the board badge (Task 9, sandbox SV2).
import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest'

vi.mock('../lib/supabase', () => {
  const { createMockSupabase } = require('./mocks/supabase')
  return { supabase: createMockSupabase() }
})
vi.mock('../utils/logger', () => ({ logError: vi.fn(), logInfo: vi.fn() }))
vi.mock('../utils/toast', () => ({
  showToast: { error: vi.fn(), warn: vi.fn(), success: vi.fn(), info: vi.fn() },
}))
// The status and needs-you glyphs, told apart by name.
vi.mock('@phosphor-icons/react', async (importOriginal) => {
  const m = await importOriginal()
  const named = (name) => (p) => <svg data-icon={name} className={p.className} />
  return {
    ...m,
    Eye: named('Eye'), Hand: named('Hand'), XCircle: named('XCircle'),
    PauseCircle: named('PauseCircle'), WarningCircle: named('WarningCircle'),
  }
})

import { render, screen, cleanup, fireEvent, within, waitFor } from '@testing-library/react'
import AgentSessionPanel from '../components/board/AgentSessionPanel'
import { useBoardStore } from '../store/boardStore'
import { useAgentStore } from '../store/agentStore'
import { useAuthStore } from '../store/authStore'
import { supabase } from '../lib/supabase'

const NOW = new Date(2026, 11, 16, 12, 0)
const at = (h, m) => new Date(2026, 11, 16, h, m).toISOString()

const session = (over) => ({
  id: 's1', title: 'Landing page redesign', tool: 'claude-code', status: 'working',
  started_at: at(11, 58), updated_at: NOW.toISOString(), needs_you_count: 1, failed_count: 1, ...over,
})

const CARDS = {
  c1: {
    id: 'c1', board_id: 'b1', column_id: 'col-doing', title: 'Fix checkout bug',
    agent_failed: 'Build broke on CI', agent_work_seconds: 600, updated_at: at(11, 50),
  },
  c2: {
    id: 'c2', board_id: 'b1', column_id: 'col-doing', title: 'Sketch the new hero',
    agent_needs_you: 'Check the hero on mobile', agent_needs_you_kind: 'review', agent_work_seconds: 300,
    agent_files: [{ path: 'Hero.jsx', added: 86, removed: 12 }],
    agent_links: { commit: { sha: 'a1b2c3d4e5', at: at(12, 24) } },
    updated_at: at(12, 24),
  },
  c3: {
    id: 'c3', board_id: 'b1', column_id: 'col-done', title: 'Add pricing tests',
    agent_work_seconds: 1140,
    agent_files: [{ path: 'a.test.js', added: 40, removed: 0 }, { path: 'b.test.js', added: 2, removed: 9 }],
    agent_links: { pr: { number: 42, state: 'open' } },
    updated_at: at(12, 19),
  },
  other: { id: 'other', board_id: 'b2', column_id: 'col-x', title: 'Not this session', agent_failed: 'nope' },
}

function seed(over) {
  useAuthStore.setState({ user: { id: 'me' }, profile: null })
  useBoardStore.setState({
    boards: {
      b1: { id: 'b1', name: 'Website', agent_session_id: 's1' },
      b2: { id: 'b2', name: 'Other', agent_session_id: null },
    },
    columns: {
      'col-doing': { id: 'col-doing', board_id: 'b1', agent_role: 'doing' },
      'col-done': { id: 'col-done', board_id: 'b1', agent_role: 'done' },
      'col-x': { id: 'col-x', board_id: 'b2' },
    },
    cards: CARDS,
    // The panel opens from the board badge: its board is loaded.
    _loadedBoardCards: new Set(['b1', 'b2']),
  })
  useAgentStore.setState({ sessions: { s1: session(over) }, sessionActivity: {} })
}

const ACTIVITY = [
  { id: 'a1', card_id: 'c3', board_id: 'b1', action: 'outcome', detail: 'Pricing tests in place', meta: { text: 'Pricing tests in place' }, created_at: at(12, 19) },
  { id: 'a2', card_id: 'c1', board_id: 'b1', action: 'started', meta: {}, created_at: at(12, 1) },
]

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  vi.clearAllMocks()
  supabase.from.mockReturnValue(supabase._createQueryBuilder({ data: ACTIVITY, error: null }))
  seed()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('AgentSessionPanel', () => {
  test('is a panel titled with the session, and × closes it', () => {
    const onClose = vi.fn()
    render(<AgentSessionPanel sessionId="s1" onClose={onClose} />)
    const panel = screen.getByRole('complementary', { name: 'Agent session' })
    expect(within(panel).getByRole('heading', { name: 'Landing page redesign' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalled()
  })

  test('a paused session says when it resumes, and why', () => {
    seed({ status: 'paused', resumes_at: at(15, 40), status_reason: 'Paused by a usage limit.', needs_you_count: 0 })
    render(<AgentSessionPanel sessionId="s1" onClose={vi.fn()} />)
    const status = screen.getByRole('region', { name: 'Status' })
    expect(status).toHaveTextContent('Paused · resumes 3:40 pm')
    expect(status).toHaveTextContent('Paused by a usage limit.')
    expect(status.querySelector('[data-icon="PauseCircle"]')).not.toBeNull()
  })

  test('an errored session shows Error with a danger WarningCircle and the reason', () => {
    seed({ status: 'error', status_reason: 'Build server down', needs_you_count: 0, failed_count: 0 })
    render(<AgentSessionPanel sessionId="s1" onClose={vi.fn()} />)
    const status = screen.getByRole('region', { name: 'Status' })
    expect(status).toHaveTextContent('Error')
    expect(status).toHaveTextContent('Build server down')
    expect(status.querySelector('[data-icon="WarningCircle"]').getAttribute('class')).toContain('text-[var(--text-danger)]')
  })

  test('otherwise the status is the state word', () => {
    seed({ needs_you_count: 0, failed_count: 0 })
    render(<AgentSessionPanel sessionId="s1" onClose={vi.fn()} />)
    expect(screen.getByRole('region', { name: 'Status' })).toHaveTextContent('Working')
  })

  test('the facts: tool, started, time since it started, cards done, files', () => {
    render(<AgentSessionPanel sessionId="s1" onClose={vi.fn()} />)
    const facts = screen.getByRole('region', { name: 'Session' })
    expect(facts).toHaveTextContent('ToolClaude Code')
    expect(facts).toHaveTextContent('Started11:58')
    // 11:58 to now (12:00), not the cards' 600 + 300 + 1140 s added up.
    expect(facts).toHaveTextContent('Time2 min')
    expect(facts).toHaveTextContent('Cards done1/3')
    expect(facts).toHaveTextContent('Files3 · +128 −21')
  })

  test('a paused session\'s time stops at its last write', () => {
    seed({ status: 'paused', resumes_at: at(15, 40), updated_at: at(11, 59), needs_you_count: 0 })
    render(<AgentSessionPanel sessionId="s1" onClose={vi.fn()} />)
    expect(screen.getByRole('region', { name: 'Session' })).toHaveTextContent('Time1 min')
  })

  test('Needs you lists the failed card (danger XCircle) and the review card (Eye), only this session\'s', () => {
    render(<AgentSessionPanel sessionId="s1" onClose={vi.fn()} />)
    const section = screen.getByRole('region', { name: 'Needs you' })
    const rows = within(section).getAllByRole('button')
    expect(rows).toHaveLength(2)
    const failed = rows.find((r) => r.textContent.includes('Fix checkout bug'))
    expect(failed).toHaveTextContent('Build broke on CI')
    expect(failed.querySelector('[data-icon="XCircle"]').getAttribute('class')).toContain('text-[var(--text-danger)]')
    const review = rows.find((r) => r.textContent.includes('Sketch the new hero'))
    expect(review).toHaveTextContent('Check the hero on mobile')
    expect(review.querySelector('[data-icon="Eye"]').getAttribute('class')).toContain('text-[var(--text-warning)]')
    expect(section).not.toHaveTextContent('Not this session')
  })

  test('a needs-you row carries when the card asked or failed, from the loaded activity', async () => {
    supabase.from.mockReturnValue(supabase._createQueryBuilder({
      data: [
        ...ACTIVITY,
        { id: 'a3', card_id: 'c2', board_id: 'b1', action: 'asked', meta: { kind: 'review', text: 'Check the hero on mobile' }, created_at: at(11, 25) },
        { id: 'a4', card_id: 'c1', board_id: 'b1', action: 'failed', meta: { reason: 'Build broke on CI' }, created_at: at(11, 40) },
      ],
      error: null,
    }))
    render(<AgentSessionPanel sessionId="s1" onClose={vi.fn()} />)
    const section = screen.getByRole('region', { name: 'Needs you' })
    await waitFor(() => expect(within(section).getByRole('button', { name: /Sketch the new hero/ })).toHaveTextContent('Check the hero on mobile · 11:25'))
    expect(within(section).getByRole('button', { name: /Fix checkout bug/ })).toHaveTextContent('Build broke on CI · 11:40')
  })

  test('with no such row loaded, a needs-you row shows no time', async () => {
    render(<AgentSessionPanel sessionId="s1" onClose={vi.fn()} />)
    const activity = screen.getByRole('region', { name: 'Activity' })
    await waitFor(() => expect(within(activity).getAllByRole('listitem')).toHaveLength(2))
    const review = screen.getByRole('button', { name: /Sketch the new hero/ })
    expect(review).toHaveTextContent(/Check the hero on mobile$/)
  })

  test('a question card wears Hand', () => {
    useBoardStore.setState((s) => ({ cards: { ...s.cards, c2: { ...s.cards.c2, agent_needs_you_kind: 'question' } } }))
    render(<AgentSessionPanel sessionId="s1" onClose={vi.fn()} />)
    const section = screen.getByRole('region', { name: 'Needs you' })
    expect(section.querySelector('[data-icon="Hand"]')).not.toBeNull()
  })

  test('clicking a needs-you row opens that card\'s dialog', () => {
    const opened = vi.fn()
    window.addEventListener('kolumn:open-card', opened)
    try {
      render(<AgentSessionPanel sessionId="s1" onClose={vi.fn()} />)
      fireEvent.click(screen.getByRole('button', { name: /Fix checkout bug/ }))
      expect(opened).toHaveBeenCalledTimes(1)
      expect(opened.mock.calls[0][0].detail).toEqual({ cardId: 'c1' })
    } finally {
      window.removeEventListener('kolumn:open-card', opened)
    }
  })

  test('a needs-you row keeps its time when the question is cut', () => {
    useAgentStore.setState({
      sessionActivity: { s1: [{ id: 'q1', card_id: 'c2', board_id: 'b1', action: 'asked', created_at: at(12, 25), meta: { kind: 'review' } }] },
    })
    render(<AgentSessionPanel sessionId="s1" onClose={vi.fn()} />)
    const section = screen.getByRole('region', { name: 'Needs you' })
    const question = within(section).getByText('Check the hero on mobile')
    expect(question.className).toContain('truncate')
    expect(question.nextElementSibling.className).toContain('shrink-0')
    expect(question.nextElementSibling.textContent).toMatch(/^ · /)
  })

  test('an activity line\'s card name opens that card', () => {
    useAgentStore.setState({
      sessionActivity: { s1: [{ id: 'x1', card_id: 'c3', board_id: 'b1', action: 'started', created_at: at(12, 1), meta: { steps: 1 } }] },
    })
    const opened = vi.fn()
    window.addEventListener('kolumn:open-card', opened)
    try {
      render(<AgentSessionPanel sessionId="s1" onClose={vi.fn()} />)
      const activity = screen.getByRole('region', { name: 'Activity' })
      fireEvent.click(within(activity).getByRole('button', { name: 'Add pricing tests' }))
      expect(opened.mock.calls[0][0].detail).toEqual({ cardId: 'c3' })
    } finally {
      window.removeEventListener('kolumn:open-card', opened)
    }
  })

  test('no Needs you section when nothing needs you', () => {
    useBoardStore.setState({ cards: { c3: CARDS.c3 } })
    render(<AgentSessionPanel sessionId="s1" onClose={vi.fn()} />)
    expect(screen.queryByRole('region', { name: 'Needs you' })).toBeNull()
  })

  test('Activity is the session\'s timeline across its boards, each line naming its card', async () => {
    render(<AgentSessionPanel sessionId="s1" onClose={vi.fn()} />)
    const activity = screen.getByRole('region', { name: 'Activity' })
    await waitFor(() => expect(within(activity).getAllByRole('listitem')).toHaveLength(2))
    const items = within(activity).getAllByRole('listitem')
    // Short: the state word and the card, not the whole outcome.
    expect(items[0]).toHaveTextContent(/^\d\d:\d\dDone · Add pricing tests$/)
    expect(items[1]).toHaveTextContent('Started · Fix checkout bug')
    expect(supabase.from).toHaveBeenCalledWith('card_activity')
  })

  test('listens for new activity on the session\'s boards while open', () => {
    const { unmount } = render(<AgentSessionPanel sessionId="s1" onClose={vi.fn()} />)
    expect(supabase.channel).toHaveBeenCalled()
    const channel = supabase.channel.mock.results.at(-1).value
    expect(channel.on.mock.calls[0][1]).toMatchObject({ event: 'INSERT', table: 'card_activity', filter: 'board_id=eq.b1' })
    unmount()
    expect(supabase.removeChannel).toHaveBeenCalledWith(channel)
  })

  test('Links shows the latest PR and commit across the cards', () => {
    render(<AgentSessionPanel sessionId="s1" onClose={vi.fn()} />)
    const links = screen.getByRole('region', { name: 'Links' })
    // The card dialog's one-line shape (owner's pick 2026-12-17).
    expect(links).toHaveTextContent('#42 · open')
    expect(links).toHaveTextContent('a1b2c3d · 12:24')
    // No web address: plain rows, nothing to open.
    expect(within(links).queryByRole('button')).toBeNull()
  })

  test('a link with a web address opens it in a new tab; any other address is not followed', () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    useBoardStore.setState((s) => ({
      cards: {
        ...s.cards,
        c2: { ...s.cards.c2, agent_links: { commit: { sha: 'a1b2c3d4e5', url: 'javascript:alert(1)' } } },
        c3: { ...s.cards.c3, agent_links: { pr: { number: 42, state: 'open', url: 'https://github.com/o/r/pull/42' } } },
      },
    }))
    render(<AgentSessionPanel sessionId="s1" onClose={vi.fn()} />)
    const links = screen.getByRole('region', { name: 'Links' })
    fireEvent.click(within(links).getByRole('button', { name: 'Pull request #42, open, opens in a new tab' }))
    expect(open).toHaveBeenCalledWith('https://github.com/o/r/pull/42', '_blank', 'noopener,noreferrer')
    expect(within(links).getAllByRole('button')).toHaveLength(1)
    open.mockRestore()
  })

  test('a commit time that isn\'t a date is left out, not thrown', () => {
    useBoardStore.setState((s) => ({
      cards: { ...s.cards, c2: { ...s.cards.c2, agent_links: { commit: { sha: 'a1b2c3d4e5', at: 'yesterday' } } } },
    }))
    render(<AgentSessionPanel sessionId="s1" onClose={vi.fn()} />)
    const links = screen.getByRole('region', { name: 'Links' })
    expect(links).toHaveTextContent(/a1b2c3d$/)
  })

  test('a session on two boards loads the one not open yet and counts its cards', async () => {
    const far = {
      id: 'c9', board_id: 'b3', column_id: 'col-b3-doing', title: 'Wire the API',
      agent_needs_you: 'Which endpoint?', agent_work_seconds: 120, updated_at: at(11, 59),
    }
    useBoardStore.setState((s) => ({
      boards: { ...s.boards, b3: { id: 'b3', name: 'API', agent_session_id: 's1' } },
    }))
    supabase.from.mockImplementation((table) => supabase._createQueryBuilder(
      table === 'cards' ? { data: [far], error: null }
        : table === 'columns' ? { data: [{ id: 'col-b3-doing', board_id: 'b3', agent_role: 'doing', position: 0 }], error: null }
          : table === 'card_activity' ? { data: ACTIVITY, error: null }
            : { data: [], error: null },
    ))
    render(<AgentSessionPanel sessionId="s1" onClose={vi.fn()} />)
    const section = await screen.findByRole('button', { name: /Wire the API/ })
    expect(section).toHaveTextContent('Which endpoint?')
    expect(screen.getByRole('region', { name: 'Session' })).toHaveTextContent('Cards done1/4')
  })

  test('nothing for a session that is not loaded', () => {
    const { container } = render(<AgentSessionPanel sessionId="nope" onClose={vi.fn()} />)
    expect(container).toBeEmptyDOMElement()
  })
})
