// Agent sessions on the real kanban card and the board header (Task 8).
import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent, act } from '@testing-library/react'
import { useBoardStore } from '../store/boardStore'
import { useAgentStore } from '../store/agentStore'

vi.mock('../store/authStore', () => ({
  useAuthStore: vi.fn((sel) => sel({ profile: { display_name: 'Alice' } })),
}))
vi.mock('../store/settingsStore', () => ({
  useSettingsStore: vi.fn((sel) => sel({
    font: 'default', labelStyle: 'default', toggleLabelStyle: vi.fn(),
    iconStyle: 'plain', toggleIconStyle: vi.fn(), ghostBoards: {},
  })),
}))
vi.mock('../components/board/DynamicIcon', () => ({ default: ({ name }) => <span>{name}</span> }))

const { default: Card } = await import('../components/board/Card')
const { default: AgentBoardBadge } = await import('../components/board/AgentBoardBadge')

const base = {
  id: 'c1', board_id: 'b1', column_id: 'col-todo', title: 'Fix login', task_number: 3,
  priority: 'medium', completed: false, icon: null, checklist: [], assignee_name: '',
}
const root = (container) => container.firstChild

function seed({ role = 'todo', session = true, status = 'working' } = {}) {
  useAgentStore.setState({ sessions: session ? { s1: { id: 's1', status } } : {} })
  useBoardStore.setState({
    cards: {}, labels: {}, cardLabels: {}, _tempIdMap: {},
    boards: { b1: { id: 'b1', agent_session_id: session ? 's1' : null } },
    columns: { 'col-todo': { id: 'col-todo', board_id: 'b1', agent_role: role } },
  })
}

afterEach(() => cleanup())

describe('agent card', () => {
  beforeEach(() => seed())

  test('agent_note shows as the now-doing line on a doing card of a working session', () => {
    seed({ role: 'doing' })
    render(<Card card={{ ...base, agent_note: 'Editing Hero.jsx' }} onClick={vi.fn()} />)
    expect(screen.getByText('Editing Hero.jsx')).toBeInTheDocument()
  })

  test('a card the person dragged out of doing no longer shows the note', () => {
    seed({ role: 'todo' })
    render(<Card card={{ ...base, agent_note: 'Editing Hero.jsx' }} onClick={vi.fn()} />)
    expect(screen.queryByText('Editing Hero.jsx')).toBeNull()
  })

  test('a doing card of a done or stopped session wears no working mark and hides the note', () => {
    for (const status of ['done', 'stopped']) {
      seed({ role: 'doing', status })
      const { container, unmount } = render(<Card card={{ ...base, agent_note: 'Editing' }} onClick={vi.fn()} />)
      const cls = root(container).className
      expect(cls).not.toContain('outline-[var(--border-mark)]')
      expect(cls).not.toContain('opacity-75')
      expect(screen.queryByText('Editing')).toBeNull()
      expect(screen.queryByRole('button', { name: /agent is working on it/ })).toBeNull()
      unmount()
    }
  })

  test('a done session still calls you: the flagged card keeps its ring and question', () => {
    seed({ role: 'doing', status: 'done' })
    const { container } = render(<Card card={{ ...base, agent_needs_you: 'Which API?' }} onClick={vi.fn()} />)
    expect(root(container).className).toContain('outline-[var(--text-warning)]')
    expect(screen.getByText('Which API?')).toBeInTheDocument()
  })

  test('a plain card shows no agent line and no dismiss', () => {
    render(<Card card={base} onClick={vi.fn()} />)
    expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull()
  })

  test('agent_needs_you shows the question, a ring, the spoken name and Dismiss', () => {
    const dismiss = vi.fn()
    useAgentStore.setState({ dismissNeedsYou: dismiss })
    const { container } = render(<Card card={{ ...base, agent_needs_you: 'Which API?' }} onClick={vi.fn()} />)
    expect(screen.getByText('Which API?')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Task: Fix login, needs you' })).toBeInTheDocument()
    const cls = root(container).className
    expect(cls).toContain('outline-[var(--text-warning)]')
    expect(cls).not.toContain('opacity-75')
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(dismiss).toHaveBeenCalledWith('c1')
  })

  test('the dismiss wrapper is out of flow, top-right (not `relative`, which would beat `absolute`)', () => {
    render(<Card card={{ ...base, agent_needs_you: 'Which API?' }} onClick={vi.fn()} />)
    const wrap = screen.getByRole('button', { name: 'Dismiss' }).closest('.absolute')
    expect(wrap).not.toBeNull()
    const cls = wrap.className.split(/\s+/)
    expect(cls).toContain('top-2')
    expect(cls).toContain('right-2')
    expect(cls).not.toContain('relative')
  })

  test('a doing card whose column is missing from the store does not throw', () => {
    useBoardStore.setState({ columns: {} })
    expect(() => render(<Card card={base} onClick={vi.fn()} />)).not.toThrow()
  })

  test('the ring and the footnote live on the same element: the whole card', () => {
    const { container } = render(<Card card={{ ...base, agent_needs_you: 'Which API?' }} onClick={vi.fn()} />)
    expect(root(container).contains(screen.getByText('Which API?'))).toBe(true)
  })

  test('a card in the doing column wears the working mark; todo and done do not', () => {
    seed({ role: 'doing' })
    const { container, unmount } = render(<Card card={{ ...base, agent_note: 'Editing' }} onClick={vi.fn()} />)
    expect(root(container).className).toContain('outline-[var(--border-mark)]')
    expect(root(container).className).toContain('opacity-75')
    expect(root(container).contains(screen.getByText('Editing'))).toBe(true)
    unmount()
    for (const role of ['todo', 'done']) {
      seed({ role })
      const r = render(<Card card={base} onClick={vi.fn()} />)
      expect(root(r.container).className).not.toContain('outline-[var(--border-mark)]')
      r.unmount()
    }
  })

  test('doing and flagged: the honey ring wins, the note still shows', () => {
    seed({ role: 'doing' })
    const { container } = render(<Card card={{ ...base, agent_note: 'Editing', agent_needs_you: 'Which API?' }} onClick={vi.fn()} />)
    const cls = root(container).className
    expect(cls).toContain('outline-[var(--text-warning)]')
    expect(cls).not.toContain('outline-[var(--border-mark)]')
    expect(cls).not.toContain('opacity-75')
    expect(screen.getByText('Editing')).toBeInTheDocument()
  })

  test('a doing column on a board with no session adds nothing', () => {
    seed({ role: 'doing', session: false })
    const { container } = render(<Card card={base} onClick={vi.fn()} />)
    expect(root(container).className).not.toContain('outline-[var(--border-mark)]')
  })
})

describe('board header badge', () => {
  const session = (over) => ({ id: 's1', tool: 'claude-code', status: 'active', updated_at: new Date().toISOString(), needs_you_count: 0, ...over })
  beforeEach(() => seed())

  test('shows tool, state and N need you', () => {
    useAgentStore.setState({ sessions: { s1: session({ needs_you_count: 2 }) } })
    render(<AgentBoardBadge boardId="b1" />)
    expect(screen.getByText('Claude Code · Working · 2 need you')).toBeInTheDocument()
  })

  test('one flagged card reads "1 needs you"', () => {
    useAgentStore.setState({ sessions: { s1: session({ needs_you_count: 1 }) } })
    render(<AgentBoardBadge boardId="b1" />)
    expect(screen.getByText('Claude Code · Working · 1 needs you')).toBeInTheDocument()
  })

  test('only waiting_for set on a live session says Needs you, no count', () => {
    useAgentStore.setState({ sessions: { s1: session({ waiting_for: 'Which DB?' }) } })
    render(<AgentBoardBadge boardId="b1" />)
    expect(screen.getByText('Claude Code · Needs you')).toBeInTheDocument()
  })

  test('a stopped session drops the count', () => {
    useAgentStore.setState({ sessions: { s1: session({ status: 'stopped', needs_you_count: 2 }) } })
    render(<AgentBoardBadge boardId="b1" />)
    expect(screen.getByText('Claude Code · Stopped')).toBeInTheDocument()
  })

  test('a done session keeps its count', () => {
    useAgentStore.setState({ sessions: { s1: session({ status: 'done', needs_you_count: 1 }) } })
    render(<AgentBoardBadge boardId="b1" />)
    expect(screen.getByText('Claude Code · Done · 1 needs you')).toBeInTheDocument()
  })

  test('turns Quiet while you watch, with no other render', () => {
    vi.useFakeTimers()
    try {
      const t0 = Date.parse('2026-12-15T12:00:00Z')
      vi.setSystemTime(t0)
      useAgentStore.setState({ sessions: { s1: session({ updated_at: new Date(t0 - 9 * 60000).toISOString() }) } })
      render(<AgentBoardBadge boardId="b1" />)
      expect(screen.getByText('Claude Code · Working')).toBeInTheDocument()
      act(() => { vi.advanceTimersByTime(120000) })
      expect(screen.getByText('Claude Code · Quiet')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  test('working with nothing flagged has no count', () => {
    useAgentStore.setState({ sessions: { s1: session() } })
    render(<AgentBoardBadge boardId="b1" />)
    expect(screen.getByText('Claude Code · Working')).toBeInTheDocument()
  })

  test('nothing for a board without a session, or a session not loaded', () => {
    useAgentStore.setState({ sessions: { s1: session() } })
    seed({ session: false })
    const a = render(<AgentBoardBadge boardId="b1" />)
    expect(a.container).toBeEmptyDOMElement()
    a.unmount()
    seed()
    useAgentStore.setState({ sessions: {} })
    const b = render(<AgentBoardBadge boardId="b1" />)
    expect(b.container).toBeEmptyDOMElement()
  })
})
