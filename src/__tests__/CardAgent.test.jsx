// Agent sessions on the real kanban card and the board header (Task 8).
import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within, cleanup, fireEvent, act } from '@testing-library/react'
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
vi.mock('../components/board/DynamicIcon', () => ({ default: ({ name }) => <span data-icon={name}>{name}</span> }))
// The needs-you line's glyph, told apart by name.
vi.mock('@phosphor-icons/react', async (importOriginal) => {
  const m = await importOriginal()
  return {
    ...m,
    Eye: (p) => <svg data-icon="Eye" className={p.className} />,
    Hand: (p) => <svg data-icon="Hand" className={p.className} />,
  }
})

const { default: Card } = await import('../components/board/Card')
const { default: CardVisual } = await import('../components/board/CardVisual')
const { default: AgentBoardBadge } = await import('../components/board/AgentBoardBadge')

const base = {
  id: 'c1', board_id: 'b1', column_id: 'col-todo', title: 'Fix login', task_number: 3,
  priority: 'medium', completed: false, icon: null, checklist: [], assignee_name: '',
}
const root = (container) => container.firstChild

function seed({ role = 'todo', session = true, status = 'working', current = null, updatedAt = new Date().toISOString(), waitingFor = null } = {}) {
  useAgentStore.setState({ sessions: session ? { s1: { id: 's1', status, current_card_id: current, updated_at: updatedAt, waiting_for: waitingFor } } : {} })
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

  test('a doing card of a done or stopped session keeps its note, plain, and is not spoken as worked on', () => {
    for (const status of ['done', 'stopped']) {
      seed({ role: 'doing', status, current: 'c1' })
      const { container, unmount } = render(<Card card={{ ...base, agent_note: 'Editing' }} onClick={vi.fn()} />)
      const cls = root(container).className
      expect(cls).not.toContain('outline-[var(--border-mark)]')
      expect(cls).not.toContain('opacity-75')
      expect(screen.getByText('Editing')).toBeInTheDocument()
      expect(container.querySelector('.agent-wave')).toBeNull()
      expect(screen.queryByRole('button', { name: /agent is working on it/ })).toBeNull()
      unmount()
    }
  })

  test('live only on the session\'s current card: the wave and the spoken name', () => {
    seed({ role: 'doing', current: 'c1' })
    const a = render(<Card card={{ ...base, agent_note: 'Editing' }} onClick={vi.fn()} />)
    expect(a.container.querySelector('.agent-wave')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Task: Fix login, agent is working on it' })).toBeInTheDocument()
    a.unmount()
    seed({ role: 'doing', current: 'other' })
    const b = render(<Card card={{ ...base, agent_note: 'Editing' }} onClick={vi.fn()} />)
    expect(b.container.querySelector('.agent-wave')).toBeNull()
  })

  test('live follows the derived state: a quiet session or one waiting on you shows no wave and no clock', () => {
    const since = new Date(Date.now() - 65 * 1000).toISOString()
    const live = { ...base, agent_note: 'Editing', agent_doing_since: since }
    // Control: a working session on this card waves and ticks mm:ss.
    seed({ role: 'doing', current: 'c1' })
    const a = render(<Card card={live} onClick={vi.fn()} />)
    expect(a.container.querySelector('.agent-wave')).not.toBeNull()
    expect(screen.getByText(/^\d+:\d\d$/)).toBeInTheDocument()
    a.unmount()
    // Quiet: no write for 11 minutes.
    seed({ role: 'doing', current: 'c1', updatedAt: new Date(Date.now() - 11 * 60 * 1000).toISOString() })
    const b = render(<Card card={live} onClick={vi.fn()} />)
    expect(b.container.querySelector('.agent-wave')).toBeNull()
    expect(screen.queryByText(/^\d+:\d\d$/)).toBeNull()
    expect(screen.queryByRole('button', { name: /agent is working on it/ })).toBeNull()
    b.unmount()
    // Waiting on a session question.
    seed({ role: 'doing', current: 'c1', waitingFor: 'Which branch?' })
    const c = render(<Card card={live} onClick={vi.fn()} />)
    expect(c.container.querySelector('.agent-wave')).toBeNull()
    expect(screen.queryByText(/^\d+:\d\d$/)).toBeNull()
    c.unmount()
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

  test('a blocked reason is in the card name, not only in its hover tooltip', () => {
    render(<Card card={{ ...base, agent_blocked: 'Waits on checkout' }} onClick={vi.fn()} />)
    expect(screen.getByRole('button', { name: /blocked: Waits on checkout/ })).toBeInTheDocument()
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

  test('no agent card wears the blue working mark or fades, doing and live included', () => {
    for (const role of ['todo', 'doing', 'done']) {
      seed({ role, current: 'c1' })
      const r = render(<Card card={{ ...base, agent_note: 'Editing' }} onClick={vi.fn()} />)
      expect(root(r.container).className).not.toContain('outline-[var(--border-mark)]')
      expect(root(r.container).className).not.toContain('opacity-75')
      r.unmount()
    }
  })

  test('fix 4: a doing card that is not the live one still counts its minutes', () => {
    vi.useFakeTimers()
    try {
      const t0 = Date.parse('2026-12-16T12:00:00Z')
      vi.setSystemTime(t0)
      seed({ role: 'doing', current: 'other' })
      render(<Card card={{ ...base, agent_doing_since: new Date(t0 - 60000).toISOString() }} onClick={vi.fn()} />)
      expect(screen.getByText('1 min')).toBeInTheDocument()
      act(() => { vi.advanceTimersByTime(90000) })
      expect(screen.getByText('3 min')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  test('a failed card on a session board gets the red ring', () => {
    seed({ role: 'doing' })
    const { container } = render(<Card card={{ ...base, agent_failed: 'Crashed' }} onClick={vi.fn()} />)
    expect(root(container).className).toContain('outline-[var(--text-danger)]')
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

// Task 6: the B2 face, rendered from CardVisual's props alone.
describe('agent card face (B2)', () => {
  const T0 = Date.parse('2026-12-16T12:00:00Z')
  const labels = [{ text: 'frontend', color: 'blue' }, { text: 'src/pricing', color: 'gray' }]
  const full = {
    ...base,
    description: 'Headline, three benefit lines and the FAQ.',
    assignees: ['Alice Smith'],
    assignee_refs: [{ name: 'Alice Smith', id: null }],
    checklist: [{ id: 'k1', text: 'One', done: true }, { id: 'k2', text: 'Two', done: false }],
    icon: 'Lightning',
  }
  const face = (card, props = {}) => render(
    <CardVisual
      card={card}
      onClick={vi.fn()}
      labels={labels}
      labelStyle="default"
      toggleLabelStyle={vi.fn()}
      iconStyle="boxed"
      toggleIconStyle={vi.fn()}
      onDismissNeedsYou={vi.fn()}
      {...props}
    />,
  )
  const label = (text) => screen.getByRole('button', { name: `Label ${text}, switch label style` })

  // RF 3: captured from CardVisual before the agent face existed. A card
  // that is not on a session board must render byte-for-byte as before.
  test('a non-agent card renders exactly as before', () => {
    const agentish = {
      ...full, agent_kind: 'design', agent_outcome: 'Shipped.', agent_note: 'Editing',
      agent_estimate_min: 10, agent_tests: { passed: 3, failed: 0 }, agent_blocked: 'Waits',
      agent_files: [{ path: 'a.js', added: 2, removed: 1 }], agent_links: { pr: { number: 4 } },
    }
    const a = face(full)
    expect(a.container.innerHTML).toMatchSnapshot('plain')
    a.unmount()
    const b = face({ ...full, priority: 'high' }, { labelStyle: 'alt', iconStyle: 'plain', mark: 'working' })
    expect(b.container.innerHTML).toMatchSnapshot('alt labels, working mark')
    b.unmount()
    const c = face({ ...agentish, agent_needs_you: 'Which API?', agent_failed: 'Crashed', agent_needs_you_kind: 'review' })
    expect(c.container.innerHTML).toMatchSnapshot('agent fields, no agent prop')
  })

  test('the kind picks the icon', () => {
    face({ ...full, agent_kind: 'design' }, { agent: true, agentRole: 'todo' })
    expect(document.querySelector('[data-icon="PaintBrush"]')).not.toBeNull()
    expect(document.querySelector('[data-icon="Lightning"]')).toBeNull()
  })

  test('labels are outlined whatever the setting; a path keeps its case', () => {
    face(full, { agent: true, agentRole: 'todo', labelStyle: 'dot' })
    expect(label('src/pricing').textContent).toBe('src/pricing')
    expect(label('src/pricing').className.split(/\s+/)).not.toContain('capitalize')
    expect(label('frontend').className.split(/\s+/)).toContain('capitalize')
  })

  test('no assignee avatar and no fade', () => {
    const { container } = face(full, { agent: true, agentRole: 'doing', agentLive: true })
    expect(screen.queryByText(/^Assigned to/)).toBeNull()
    expect(root(container).className).not.toContain('opacity-75')
    expect(root(container).className).not.toContain('outline-[var(--border-mark)]')
  })

  test('done: the outcome, in primary text, replaces the description', () => {
    face({ ...full, agent_outcome: 'Found 6 issues.' }, { agent: true, agentRole: 'done' })
    expect(screen.getByText('Found 6 issues.').className).toContain('text-[var(--text-primary)]')
    expect(screen.queryByText(full.description)).toBeNull()
  })

  test('failed: a red ring; the question still shows, with Dismiss', () => {
    const onDismissNeedsYou = vi.fn()
    const { container } = face(
      { ...full, agent_failed: 'Crashed', agent_needs_you: 'Which API?' },
      { agent: true, agentRole: 'doing', onDismissNeedsYou },
    )
    const cls = root(container).className
    expect(cls).toContain('outline-[var(--text-danger)]')
    expect(cls).not.toContain('outline-[var(--text-warning)]')
    expect(screen.getByText('Which API?')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(onDismissNeedsYou).toHaveBeenCalledWith('c1')
  })

  test('failed alone still offers Dismiss', () => {
    const onDismissNeedsYou = vi.fn()
    face({ ...full, agent_failed: 'Crashed' }, { agent: true, agentRole: 'doing', onDismissNeedsYou })
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(onDismissNeedsYou).toHaveBeenCalledWith('c1')
  })

  test('a review ask wears Eye, a question Hand', () => {
    const a = face({ ...full, agent_needs_you: 'Check the tone?', agent_needs_you_kind: 'review' }, { agent: true, agentRole: 'done' })
    expect(screen.getByText('Check the tone?').parentElement.querySelector('[data-icon]').dataset.icon).toBe('Eye')
    a.unmount()
    face({ ...full, agent_needs_you: 'Which API?', agent_needs_you_kind: 'question' }, { agent: true, agentRole: 'doing' })
    expect(screen.getByText('Which API?').parentElement.querySelector('[data-icon]').dataset.icon).toBe('Hand')
  })

  test('live: the note runs the agent wave; not live: plain', () => {
    const a = face({ ...full, agent_note: 'Editing Hero.jsx' }, { agent: true, agentRole: 'doing', agentLive: true })
    expect(a.container.querySelector('.agent-wave')).not.toBeNull()
    expect(screen.getByText('Editing Hero.jsx')).toBeInTheDocument()
    a.unmount()
    const b = face({ ...full, agent_note: 'Editing Hero.jsx' }, { agent: true, agentRole: 'doing', agentLive: false })
    expect(b.container.querySelector('.agent-wave')).toBeNull()
    expect(screen.getByText('Editing Hero.jsx').className).toContain('text-[var(--text-secondary)]')
  })

  test('chips: estimate, tests, Blocked, steps; the receipt', () => {
    face({
      ...full, agent_estimate_min: 10, agent_tests: { passed: 12, failed: 0 }, agent_blocked: 'Waits on checkout',
      agent_files: [{ path: 'a.js', added: 80, removed: 10 }, { path: 'b.js', added: 6, removed: 2 }],
      agent_links: { pr: { number: 42 }, commit: { sha: 'a1b2c3d4e5f6' } },
    }, { agent: true, agentRole: 'todo' })
    expect(screen.getByText('~10 min')).toBeInTheDocument()
    expect(screen.getByText('12/12')).toBeInTheDocument()
    expect(screen.getByText('Blocked')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Checklist 1 of 2' })).toBeInTheDocument()
    expect(screen.getByText('2 files')).toBeInTheDocument()
    expect(screen.getByText('+86')).toBeInTheDocument()
    expect(screen.getByText('−12')).toBeInTheDocument()
    expect(screen.getByText('#42')).toBeInTheDocument()
    expect(screen.getByText('a1b2c3d')).toBeInTheDocument()
  })

  test('chip order: tests, Blocked, time, then steps', () => {
    face({
      ...full, agent_estimate_min: 5, agent_tests: { passed: 10, failed: 2 }, agent_blocked: 'Waits on checkout',
    }, { agent: true, agentRole: 'todo' })
    const steps = screen.getByRole('button', { name: 'Checklist 1 of 2' })
    const chips = [...steps.parentElement.children].map((el) => el.textContent.replace(/: .*$/, ''))
    expect(chips).toEqual(['2 failing', 'Blocked', '~5 min', '1/2'])
  })

  test('the chips wrap to a second line rather than run past the card', () => {
    face({
      ...full, agent_estimate_min: 5, agent_tests: { passed: 10, failed: 2 }, agent_blocked: 'Waits on checkout',
    }, { agent: true, agentRole: 'todo' })
    const row = screen.getByRole('button', { name: 'Checklist 1 of 2' }).parentElement
    expect(row.className).toMatch(/\bflex-wrap\b/)
    expect(row.className).toMatch(/\bmin-w-0\b/)
  })

  test('chips and the agent lines stack in one 8px block, no negative margin', () => {
    const { container } = face(
      { ...full, agent_note: 'Resizing the PNGs', agent_needs_you: 'Which API?', agent_needs_you_kind: 'question' },
      { agent: true, agentRole: 'doing' },
    )
    const note = screen.getByText('Resizing the PNGs')
    const block = note.parentElement
    expect(block.className).toBe('flex flex-col gap-2')
    expect(within(block).getByRole('button', { name: 'Checklist 1 of 2' })).toBeTruthy()
    expect(within(block).getByText('Which API?')).toBeTruthy()
    expect(container.innerHTML).not.toMatch(/-mt-1\b/)
  })

  test('the receipt is one clipped line of unbreakable pieces, most important first', () => {
    face({
      ...full,
      agent_files: [{ path: 'a.js', added: 80, removed: 10 }, { path: 'b.js', added: 6, removed: 2 }],
      agent_links: { pr: { number: 42 }, commit: { sha: 'a1b2c3d4e5f6' } },
    }, { agent: true, agentRole: 'doing' })
    const line = screen.getByText('2 files').closest('.h-4')
    // One line high, clipped, no wrapping inside a piece: a piece that does
    // not fit wraps to the hidden second line and drops off whole.
    expect(line.className).toMatch(/\bflex-wrap\b/)
    expect(line.className).toMatch(/\boverflow-hidden\b/)
    expect(line.className).toMatch(/\bwhitespace-nowrap\b/)
    const pieces = [...line.children].map((el) => el.textContent)
    expect(pieces).toEqual(['2 files', '·+86−12', '·#42', '·a1b2c3d'])
  })

  test('live clock reads mm:ss from the now it is given', () => {
    const since = new Date(T0 - (12 * 60 + 4) * 1000).toISOString()
    face({ ...full, agent_doing_since: since }, { agent: true, agentRole: 'doing', agentLive: true, now: T0 })
    expect(screen.getByText('12:04')).toBeInTheDocument()
  })

  test('fix 1: the failure reason is in the card\'s accessible name', () => {
    face({ ...full, agent_failed: 'Build crashed on CI' }, { agent: true, agentRole: 'doing' })
    expect(screen.getByRole('button', { name: /^Task: Fix login, .*failed: Build crashed on CI/ })).toBeInTheDocument()
  })

  test('fix 2: the composer\'s working mark never reaches an agent card; other marks do', () => {
    const a = face(full, { agent: true, agentRole: 'doing', mark: 'working' })
    expect(root(a.container).className).not.toContain('outline-[var(--border-mark)]')
    expect(root(a.container).className).not.toContain('opacity-75')
    a.unmount()
    const b = face(full, { agent: true, agentRole: 'doing', mark: 'answer' })
    expect(root(b.container).className).toContain('outline-[var(--border-mark)]')
  })

  test('fix 3: no receipt on a card that changed no files, PR or commit alone', () => {
    const { container } = face({ ...full, agent_links: { pr: { number: 42 }, commit: { sha: 'a1b2c3d4' } } }, { agent: true, agentRole: 'done' })
    expect(screen.queryByText('#42')).toBeNull()
    expect(screen.queryByText('a1b2c3d')).toBeNull()
    expect(container.querySelector('.font-mono.border-t')).toBeNull()
  })

  test('a done card with files and no tests says No tests', () => {
    face({ ...full, agent_files: [{ path: 'a.js', added: 1, removed: 1 }] }, { agent: true, agentRole: 'done' })
    expect(screen.getByText('No tests')).toBeInTheDocument()
  })
})
