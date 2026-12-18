import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('../lib/supabase', () => {
  const { createMockSupabase } = require('./mocks/supabase')
  return { supabase: createMockSupabase() }
})
vi.mock('../utils/logger', () => ({ logError: vi.fn(), logInfo: vi.fn() }))
vi.mock('../utils/toast', () => ({
  showToast: { error: vi.fn(), warn: vi.fn(), success: vi.fn(), info: vi.fn(), delete: vi.fn(), restore: vi.fn() },
}))
vi.mock('../components/board/DynamicIcon', () => ({ default: ({ name }) => <span data-icon={name} /> }))
vi.mock('../components/board/IconPicker', () => ({ default: () => null }))

import { render, screen, fireEvent, cleanup, within, waitFor, act } from '@testing-library/react'
import AgentTimeline from '../components/board/AgentTimeline'
import CardDetailPanel from '../components/board/CardDetailPanel'
import { useBoardStore } from '../store/boardStore'
import { useAuthStore } from '../store/authStore'
import { useAgentStore } from '../store/agentStore'
import { PAGE_SIZE } from '../constants/activity'

// Local wall-clock times, so the rendered HH:mm doesn't depend on the TZ.
const at = (h, m) => new Date(2026, 11, 16, h, m).toISOString()

const ROWS = [
  { id: 'r1', action: 'started', created_at: at(12, 6), meta: { steps: 3, card_title: 'Pricing table' } },
  { id: 'r3', action: 'tests', created_at: at(12, 31), meta: { passed: 10, failed: 2, failing: ['yearly toggle', 'price format'], card_title: 'Pricing table' } },
  { id: 'r2', action: 'files', created_at: at(12, 24), meta: { new_paths: ['src/pricing/Toggle.jsx'], card_title: 'Pricing table' } },
  { id: 'rx', action: 'checklist_added', created_at: at(12, 7), detail: 'Step' },
]

afterEach(cleanup)

describe('AgentTimeline', () => {
  test('renders the agent rows newest first, with their times, skipping the rest', () => {
    render(<AgentTimeline rows={ROWS} />)
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveTextContent('12:31')
    expect(items[0]).toHaveTextContent('Running tests — 2 failing (yearly toggle, price format)')
    expect(items[1]).toHaveTextContent('12:24')
    expect(items[1]).toHaveTextContent('Edited Toggle.jsx')
    expect(items[2]).toHaveTextContent('Started · planned 3 steps')
  })

  test('a file name is inline code', () => {
    render(<AgentTimeline rows={ROWS} />)
    const code = screen.getByText('Toggle.jsx')
    expect(code.tagName).toBe('CODE')
  })

  test('showCard names each row’s card', () => {
    render(<AgentTimeline rows={ROWS} showCard />)
    expect(screen.getAllByRole('listitem')[2]).toHaveTextContent('Started · planned 3 steps · Pricing table')
  })

  test('loading shows skeleton rows, not "Nothing yet."', () => {
    render(<AgentTimeline rows={[]} loading />)
    expect(screen.getByRole('list', { name: 'Loading' })).toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByText('Nothing yet.')).toBeNull()
  })

  test('a failed fetch says so, and Try again calls onRetry', () => {
    const onRetry = vi.fn()
    render(<AgentTimeline rows={[]} error onRetry={onRetry} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t load the activity.')
    expect(screen.queryByText('Nothing yet.')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalled()
  })

  describe('day headings', () => {
    beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(2026, 11, 16, 13, 0)) })
    afterEach(() => vi.useRealTimers())

    test('a list that is all today has none', () => {
      render(<AgentTimeline rows={ROWS} />)
      expect(screen.queryByText('Today')).toBeNull()
    })

    test('rows from another day are grouped under Today / Yesterday, as in the activity dialog', () => {
      const old = { id: 'r0', action: 'started', created_at: new Date(2026, 11, 15, 17, 5).toISOString(), meta: { steps: 1 } }
      render(<AgentTimeline rows={[...ROWS, old]} />)
      const today = screen.getByText('Today')
      const yesterday = screen.getByText('Yesterday')
      expect(within(today.parentElement).getAllByRole('listitem')).toHaveLength(3)
      expect(within(yesterday.parentElement).getAllByRole('listitem')).toHaveLength(1)
      expect(yesterday.parentElement).toHaveTextContent('17:05')
    })
  })

  test('with onOpenCard the card a line names is a button that opens it', () => {
    const onOpenCard = vi.fn()
    const rows = ROWS.map((r) => ({ ...r, card_id: 'c9' }))
    render(<AgentTimeline rows={rows} showCard onOpenCard={onOpenCard} />)
    const item = screen.getAllByRole('listitem')[2]
    expect(item).toHaveTextContent('Started · planned 3 steps · Pricing table')
    fireEvent.click(within(item).getByRole('button', { name: 'Pricing table' }))
    expect(onOpenCard).toHaveBeenCalledWith('c9')
  })

  test('a move uses the activity dialog\'s ArrowsLeftRight glyph', () => {
    const { container } = render(<AgentTimeline rows={[{ id: 'm', action: 'moved', created_at: at(12, 29), detail: 'Done', meta: {} }]} />)
    expect(container.querySelector('li svg')).toBeTruthy()
    expect(screen.getByText('Moved to Done')).toBeInTheDocument()
  })

  test('Show more appears only with onMore, and calls it', () => {
    const { rerender } = render(<AgentTimeline rows={ROWS} />)
    expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull()
    const onMore = vi.fn()
    rerender(<AgentTimeline rows={ROWS} onMore={onMore} />)
    fireEvent.click(screen.getByRole('button', { name: 'Show more' }))
    expect(onMore).toHaveBeenCalledTimes(1)
  })

  test('no empty text while loading; "Nothing yet." once loaded with nothing', () => {
    const { rerender } = render(<AgentTimeline rows={undefined} loading />)
    expect(screen.queryByText('Nothing yet.')).toBeNull()
    rerender(<AgentTimeline rows={[]} />)
    expect(screen.getByText('Nothing yet.')).toBeInTheDocument()
  })

  test('dismissed rows read You only for the signed-in user', () => {
    const rows = [
      { id: 'd1', action: 'dismissed', created_at: at(12, 22), user_id: 'u1', actor_name: 'Alice', meta: { kind: 'question' } },
      { id: 'd2', action: 'dismissed', created_at: at(12, 21), user_id: 'u2', actor_name: 'Bob', meta: { kind: 'failed' } },
    ]
    useAuthStore.setState({ user: { id: 'u1' } })
    render(<AgentTimeline rows={rows} />)
    expect(screen.getByText('You dismissed the question')).toBeInTheDocument()
    expect(screen.getByText('Bob dismissed the failure')).toBeInTheDocument()
  })
})

const agentCard = {
  id: 'c1', board_id: 'b1', column_id: 'col1', position: 0,
  title: 'Build the pricing table', description: 'Monthly and yearly', priority: 'medium', due_date: null,
  assignee_name: '', assignees: [], assignee_refs: [], icon: null,
  checklist: [{ id: 'k1', text: 'Table', done: true }, { id: 'k2', text: 'Toggle', done: true }, { id: 'k3', text: 'Tests', done: false }],
  completed: false, archived: false, updated_at: '2026-12-16T12:00:00Z',
  agent_work_seconds: 1500, agent_doing_since: null,
  agent_tests: { passed: 10, failed: 2, failing: ['yearly toggle', 'price format'] },
  agent_files: [{ path: 'src/pricing/Table.jsx', added: 120, removed: 20 }, { path: 'src/pricing/Toggle.jsx', added: 90, removed: 28 }],
  agent_links: { pr: { number: 42, state: 'open' }, commit: { sha: 'a1b2c3d4e5f6', at: at(12, 24) } },
}

describe('CardDetailPanel on a session board (DV2)', () => {
  let fetchCardActivity
  beforeEach(() => {
    fetchCardActivity = vi.fn(async () => PAGE_SIZE)
    useAuthStore.setState({ user: { id: 'u1' }, profile: { id: 'u1', display_name: 'Alice' } })
    useAgentStore.setState({ sessions: { s1: { id: 's1', tool: 'codex' } } })
    useBoardStore.setState({
      boards: { b1: { id: 'b1', name: 'Pricing launch', workspace_id: null, agent_session_id: 's1' } },
      columns: { col1: { id: 'col1', board_id: 'b1', title: 'In progress', position: 0 } },
      cards: { c1: { ...agentCard } },
      labels: {},
      cardLabels: {},
      attachments: {},
      cardActivityFeed: { c1: ROWS },
      updateCard: vi.fn(),
      fetchAttachments: vi.fn(),
      fetchCardActivity,
    })
  })

  test('the body is the timeline and the Details / Links rail', async () => {
    render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    expect(screen.getByRole('heading', { name: 'What the agent did' })).toBeInTheDocument()
    expect(screen.getByText('Running tests — 2 failing (yearly toggle, price format)')).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Description' })).toBeNull()

    const details = screen.getByRole('region', { name: 'Details' })
    expect(within(details).getByText('25 min')).toBeInTheDocument()
    expect(within(details).getByText('10/12')).toBeInTheDocument()
    expect(within(details).getByText('2/3')).toBeInTheDocument()
    expect(details).toHaveTextContent(/Files\s*2 · \+210 −48/)
    expect(within(details).getByText('Codex')).toBeInTheDocument()

    const links = screen.getByRole('region', { name: 'Links' })
    expect(links).toHaveTextContent('#42 · open')
    expect(links).toHaveTextContent('a1b2c3d · 12:24')

    await waitFor(() => expect(fetchCardActivity).toHaveBeenCalledWith('c1'))
  })

  test('Show more pages older rows with before', async () => {
    render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Show more' }))
    // Pages from the oldest row loaded (12:06), whatever order the rows are in.
    await waitFor(() => expect(fetchCardActivity).toHaveBeenCalledWith('c1', { before: at(12, 6) }))
  })

  test('an assignee names the agent; empty sections are hidden', () => {
    useBoardStore.setState((s) => ({
      cards: { c1: { ...s.cards.c1, assignee_name: 'Reviewer bot', agent_tests: null, agent_files: [], agent_links: null, checklist: [] } },
    }))
    render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    const details = screen.getByRole('region', { name: 'Details' })
    expect(within(details).getByText('Reviewer bot')).toBeInTheDocument()
    expect(within(details).queryByText('Tests')).toBeNull()
    expect(within(details).queryByText('Steps')).toBeNull()
    expect(within(details).queryByText('Files')).toBeNull()
    expect(screen.queryByRole('region', { name: 'Links' })).toBeNull()
  })

  test('a commit time that is not a date is left out, the dialog still opens', () => {
    useBoardStore.setState((s) => ({
      cards: { c1: { ...s.cards.c1, agent_links: { commit: { sha: 'a1b2c3d4e5f6', at: 'yesterday' } } } },
    }))
    render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    const links = screen.getByRole('region', { name: 'Links' })
    expect(links).toHaveTextContent('a1b2c3d')
    expect(links).not.toHaveTextContent('·')
  })

  test('"Nothing yet." waits for the first fetch', async () => {
    let resolve
    fetchCardActivity.mockImplementation(() => new Promise((r) => { resolve = r }))
    useBoardStore.setState({ cardActivityFeed: {} })
    render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    expect(screen.queryByText('Nothing yet.')).toBeNull()
    await act(async () => { resolve(0) })
    expect(screen.getByText('Nothing yet.')).toBeInTheDocument()
  })

  test('the rail shows the card\'s current failure (danger) and blocked reasons', () => {
    useBoardStore.setState((s) => ({
      cards: { c1: { ...s.cards.c1, agent_failed: 'Build crashed on CI', agent_blocked: 'Waiting on the API key' } },
      // The reason is read from the card, not from a timeline row.
      cardActivityFeed: { c1: [] },
    }))
    render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    const status = screen.getByRole('region', { name: 'Status' })
    expect(status).toHaveTextContent('Failed')
    expect(status).toHaveTextContent('Build crashed on CI')
    expect(status).toHaveTextContent('Blocked')
    expect(status).toHaveTextContent('Waiting on the API key')
    const icons = [...status.querySelectorAll('svg')].map((svg) => svg.getAttribute('class') || '')
    expect(icons.filter((c) => c.includes('text-[var(--text-danger)]'))).toHaveLength(1)
  })

  test('a question shows in Status with Dismiss, which clears it', () => {
    const dismissNeedsYou = vi.fn()
    useAgentStore.setState({ dismissNeedsYou })
    useBoardStore.setState((s) => ({
      cards: { c1: { ...s.cards.c1, agent_needs_you: 'Use Stripe or keep PayPal?', agent_needs_you_kind: 'question' } },
    }))
    render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    const status = screen.getByRole('region', { name: 'Status' })
    expect(status).toHaveTextContent('Needs you')
    expect(status).toHaveTextContent('Use Stripe or keep PayPal?')
    fireEvent.click(within(status).getByRole('button', { name: 'Dismiss' }))
    expect(dismissNeedsYou).toHaveBeenCalledWith('c1')
  })

  test('a review ask reads "Wants a check"', () => {
    useBoardStore.setState((s) => ({
      cards: { c1: { ...s.cards.c1, agent_needs_you: 'Check the tone', agent_needs_you_kind: 'review' } },
    }))
    render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    expect(screen.getByRole('region', { name: 'Status' })).toHaveTextContent('Wants a check')
  })

  test('Status comes before the timeline, so a phone reads it first', () => {
    useBoardStore.setState((s) => ({ cards: { c1: { ...s.cards.c1, agent_failed: 'Two tests still fail' } } }))
    render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    const status = screen.getByRole('region', { name: 'Status' })
    const timeline = screen.getByRole('region', { name: 'What the agent did' })
    expect(status.compareDocumentPosition(timeline) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  test('a failed fetch offers Try again, which fetches again', async () => {
    fetchCardActivity.mockResolvedValueOnce(null)
    useBoardStore.setState({ cardActivityFeed: {} })
    render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(fetchCardActivity).toHaveBeenCalledTimes(2))
  })

  test('no Status section when the card is neither failed, blocked nor asking', () => {
    render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    expect(screen.queryByRole('region', { name: 'Status' })).toBeNull()
  })

  test('the title icon is the kind icon, as on the board card', () => {
    useBoardStore.setState((s) => ({ cards: { c1: { ...s.cards.c1, agent_kind: 'code', icon: 'Lightning' } } }))
    render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    const button = screen.getByRole('button', { name: 'Change icon' })
    expect(button.querySelector('[data-icon]').dataset.icon).toBe('Code')
  })

  test('a kind with no icon, or an ordinary board, keeps the card\'s own icon', () => {
    useBoardStore.setState((s) => ({ cards: { c1: { ...s.cards.c1, agent_kind: 'unknown', icon: 'Lightning' } } }))
    const a = render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Change icon' }).querySelector('[data-icon]').dataset.icon).toBe('Lightning')
    a.unmount()
    useBoardStore.setState((s) => ({
      boards: { b1: { ...s.boards.b1, agent_session_id: null } },
      cards: { c1: { ...s.cards.c1, agent_kind: 'code' } },
    }))
    render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Change icon' }).querySelector('[data-icon]').dataset.icon).toBe('Lightning')
  })

  test('labels read as on the board card: capitalised, a path as written', () => {
    useBoardStore.setState({
      labels: { l1: { id: 'l1', board_id: 'b1', text: 'frontend', color: 'blue' }, l2: { id: 'l2', board_id: 'b1', text: 'src/pricing', color: 'gray' } },
      cardLabels: { c1: new Set(['l1', 'l2']) },
    })
    render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    const chip = (text) => screen.getByRole('button', { name: `Remove label ${text}` }).parentElement
    expect(chip('frontend').className.split(/\s+/)).toContain('capitalize')
    expect(chip('src/pricing').className.split(/\s+/)).not.toContain('capitalize')
    expect(chip('src/pricing')).toHaveTextContent('src/pricing')
  })

  test('on an ordinary board the dialog\'s labels keep their case', () => {
    useBoardStore.setState((s) => ({
      boards: { b1: { ...s.boards.b1, agent_session_id: null } },
      labels: { l1: { id: 'l1', board_id: 'b1', text: 'frontend', color: 'blue' } },
      cardLabels: { c1: new Set(['l1']) },
    }))
    render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    const chip = screen.getByRole('button', { name: 'Remove label frontend' }).parentElement
    expect(chip.className.split(/\s+/)).not.toContain('capitalize')
  })

  test('a card on an ordinary board keeps the usual body', () => {
    useBoardStore.setState((s) => ({ boards: { b1: { ...s.boards.b1, agent_session_id: null } } }))
    render(<CardDetailPanel cardId="c1" onClose={vi.fn()} />)
    expect(screen.queryByRole('heading', { name: 'What the agent did' })).toBeNull()
    expect(screen.getByRole('textbox', { name: 'Description' })).toBeInTheDocument()
  })
})
