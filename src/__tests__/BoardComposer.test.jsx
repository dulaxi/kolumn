import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react'

vi.mock('../lib/pillAgentLoop', () => ({ runPillLoop: vi.fn() }))
vi.mock('../utils/toast', () => ({
  showToast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), undoable: vi.fn() },
}))

import BoardComposer from '../components/board/composer/BoardComposer'
import { runPillLoop } from '../lib/pillAgentLoop'
import { showToast } from '../utils/toast'
import { useBoardStore } from '../store/boardStore'
import { useAuthStore } from '../store/authStore'
import { useCardSelection } from '../store/cardSelection'
import { isMacPlatform } from '../hooks/useKeyboardShortcuts'

const addCard = vi.fn()

const mod = () => (isMacPlatform() ? { metaKey: true } : { ctrlKey: true })
const bar = () => screen.getByRole('textbox')
const type = (text) => fireEvent.change(bar(), { target: { value: text } })
const enter = (extra = {}) => fireEvent.keyDown(bar(), { key: 'Enter', ...extra })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 11, 10, 0))
  addCard.mockReset()
  addCard.mockResolvedValue('new-id')
  runPillLoop.mockReset()
  Object.values(showToast).forEach((f) => f.mockReset())
  useAuthStore.setState({ markOnboardingStep: vi.fn() })
  useCardSelection.setState({ boardId: null, ids: [] })
  useBoardStore.setState({
    boards: { b1: { id: 'b1', name: 'Launch' } },
    columns: {
      done: { id: 'done', board_id: 'b1', title: 'Done', position: 1 },
      todo: { id: 'todo', board_id: 'b1', title: 'To do', position: 0 },
      other: { id: 'other', board_id: 'b2', title: 'Elsewhere', position: -1 },
    },
    cards: {},
    labels: {},
    addCard,
  })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('BoardComposer quick add', () => {
  it('shows the slash state, not "New card", while the bar holds just a /word', () => {
    render(<BoardComposer boardId="b1" />)
    type('/tri')
    expect(screen.queryByText(/New card in/)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Add card' })).toBeNull()
  })

  it('reads a card with a date and a label, then adds it to the first column', async () => {
    render(<BoardComposer boardId="b1" />)
    type('Call Sam tomorrow #urgent')
    expect(screen.getByText('New card in To do · Sat, Dec 12 · urgent')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add card' })).toBeInTheDocument()
    await act(async () => { enter() })
    expect(addCard).toHaveBeenCalledWith('b1', 'todo', { title: 'Call Sam', dueDate: '2026-12-12', labelSpecs: ['urgent'] })
    expect(bar().value).toBe('')
    expect(showToast.undoable).toHaveBeenCalledWith('Added to To do', expect.any(Function))
  })

  it('paints the date and label blue in the mirror', () => {
    render(<BoardComposer boardId="b1" />)
    type('Call Sam tomorrow #urgent')
    const mirror = document.querySelector('[data-composer-highlight]')
    const blue = [...mirror.querySelectorAll('span')].map((s) => s.textContent)
    expect(blue).toEqual(['tomorrow', '#urgent'])
  })

  it('adds one card per comma part', async () => {
    render(<BoardComposer boardId="b1" />)
    type('milk, eggs')
    expect(screen.getByText('2 new cards in To do')).toBeInTheDocument()
    await act(async () => { enter() })
    expect(addCard).toHaveBeenCalledTimes(2)
    expect(addCard).toHaveBeenNthCalledWith(1, 'b1', 'todo', { title: 'milk', dueDate: null, labelSpecs: [] })
    expect(addCard).toHaveBeenNthCalledWith(2, 'b1', 'todo', { title: 'eggs', dueDate: null, labelSpecs: [] })
    expect(showToast.undoable).toHaveBeenCalledWith('Added 2 cards to To do', expect.any(Function))
  })

  it('uses the board label’s own text', async () => {
    useBoardStore.setState({ labels: { l1: { id: 'l1', board_id: 'b1', text: 'Urgent', color: 'red' } } })
    render(<BoardComposer boardId="b1" />)
    type('Fix it #urgent')
    await act(async () => { enter() })
    expect(addCard).toHaveBeenCalledWith('b1', 'todo', { title: 'Fix it', dueDate: null, labelSpecs: ['Urgent'] })
  })

  it('does nothing on blank text', async () => {
    render(<BoardComposer boardId="b1" />)
    type('   ')
    await act(async () => { enter() })
    expect(addCard).not.toHaveBeenCalled()
    expect(runPillLoop).not.toHaveBeenCalled()
  })

  it('keeps the text and says so when the board has no columns', async () => {
    useBoardStore.setState({ columns: {} })
    render(<BoardComposer boardId="b1" />)
    type('Buy milk')
    await act(async () => { enter() })
    expect(addCard).not.toHaveBeenCalled()
    expect(showToast.error).toHaveBeenCalledWith('Add a section first')
    expect(bar().value).toBe('Buy milk')
  })

  it('only counts the cards addCard made, and keeps the rest in the bar', async () => {
    addCard.mockResolvedValueOnce('id1').mockResolvedValueOnce(null).mockResolvedValueOnce(null)
    render(<BoardComposer boardId="b1" />)
    type('milk, eggs, bread')
    await act(async () => { enter() })
    expect(addCard).toHaveBeenCalledTimes(3)
    expect(showToast.undoable).toHaveBeenCalledWith('Added to To do', expect.any(Function))
    expect(bar().value).toBe('eggs\nbread')
  })

  it('says nothing went in when addCard refuses every card', async () => {
    addCard.mockResolvedValue(null)
    render(<BoardComposer boardId="b1" />)
    type('milk, eggs')
    await act(async () => { enter() })
    expect(showToast.success).not.toHaveBeenCalled()
    expect(bar().value).toBe('milk\neggs')
  })

  it('shows a disabled ghost send button when empty', () => {
    render(<BoardComposer boardId="b1" />)
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
  })
})

describe('BoardComposer asking Kolumn', () => {
  it('sends a question through the pill loop once and shows the answer in the bar', async () => {
    let resolve
    runPillLoop.mockImplementation(() => new Promise((r) => { resolve = r }))
    render(<BoardComposer boardId="b1" />)
    type('what is overdue?')
    expect(screen.getByText('Ask Kolumn')).toBeInTheDocument()
    await act(async () => { enter() })
    await act(async () => { enter() })
    expect(runPillLoop).toHaveBeenCalledTimes(1)
    expect(runPillLoop.mock.calls[0][0]).toEqual({ text: 'what is overdue?', boardId: 'b1', boardName: 'Launch', today: '2026-12-11' })
    expect(useAuthStore.getState().markOnboardingStep).toHaveBeenCalledWith('ai')
    expect(bar()).toHaveAttribute('readonly')
    await act(async () => { resolve({ finalText: '2 cards', rows: [] }) })
    expect(screen.getByRole('status')).toHaveTextContent('2 cards')
    expect(bar()).not.toHaveAttribute('readonly')
  })

  it('shows the agent’s markdown reply as plain text', async () => {
    runPillLoop.mockResolvedValue({ finalText: 'This week: **One card** is `due`.\n- A', rows: [] })
    render(<BoardComposer boardId="b1" />)
    type('what is due?')
    await act(async () => { enter() })
    await act(async () => { enter() })
    expect(screen.getByRole('status')).toHaveTextContent('This week: One card is due. A')
  })

  it('⌘↵ flips a card into a question', async () => {
    runPillLoop.mockResolvedValue({ finalText: '', rows: [] })
    render(<BoardComposer boardId="b1" />)
    type('Buy milk')
    await act(async () => { enter(mod()) })
    expect(runPillLoop).toHaveBeenCalledTimes(1)
    expect(addCard).not.toHaveBeenCalled()
    expect(showToast.success).toHaveBeenCalledWith('Done')
  })

  it('reports failed steps as an error', async () => {
    runPillLoop.mockResolvedValueOnce({ finalText: 'Moved one, the other failed', rows: [{ ok: true }, { ok: false }] })
    render(<BoardComposer boardId="b1" />)
    type('move both to Done')
    await act(async () => { enter() })
    expect(showToast.error).toHaveBeenCalledWith('Moved one, the other failed')
    expect(showToast.info).not.toHaveBeenCalled()

    runPillLoop.mockResolvedValueOnce({ finalText: '', rows: [{ ok: false }] })
    type('move both to Done')
    await act(async () => { enter() })
    expect(showToast.error).toHaveBeenLastCalledWith('Some steps failed')
    expect(showToast.success).not.toHaveBeenCalled()
  })

  it('adds the daily-limit upgrade hint to an error', async () => {
    runPillLoop.mockResolvedValue({ error: 'You hit your daily limit.' })
    render(<BoardComposer boardId="b1" />)
    type('sort by due date')
    await act(async () => { enter() })
    expect(showToast.error).toHaveBeenCalledWith('You hit your daily limit. Upgrade from Settings → Plan.')
  })

  it('names the selected cards', async () => {
    runPillLoop.mockResolvedValue({ finalText: 'ok', rows: [] })
    useBoardStore.setState({
      cards: {
        c1: { id: 'c1', board_id: 'b1', column_id: 'todo', title: 'Alpha' },
        c2: { id: 'c2', board_id: 'b1', column_id: 'todo', title: 'Beta' },
      },
    })
    useCardSelection.setState({ boardId: 'b1', ids: ['c1', 'c2'] })
    render(<BoardComposer boardId="b1" />)
    expect(bar()).toHaveAttribute('placeholder', 'Ask about these 2 cards')
    type('which is late?')
    await act(async () => { enter() })
    expect(runPillLoop.mock.calls[0][0].text).toBe('which is late? About these cards: "Alpha", "Beta".')
  })
})

describe('BoardComposer chrome', () => {
  it('↑ in an empty bar lists what was sent this session', async () => {
    render(<BoardComposer boardId="b1" />)
    type('Buy milk')
    await act(async () => { enter() })
    type('')
    fireEvent.keyDown(bar(), { key: 'ArrowUp' })
    const item = screen.getByRole('menuitem', { name: 'Buy milk' })
    fireEvent.click(item)
    expect(bar().value).toBe('Buy milk')
  })

  it('+ opens Board instructions', () => {
    const onOpenInstructions = vi.fn()
    render(<BoardComposer boardId="b1" onOpenInstructions={onOpenInstructions} />)
    fireEvent.click(screen.getByRole('button', { name: 'Add to the board' }))
    fireEvent.click(screen.getByRole('menuitem', { name: /Board instructions/ }))
    expect(onOpenInstructions).toHaveBeenCalledTimes(1)
  })

  it('⌘J focuses the bar from anywhere', () => {
    render(<BoardComposer boardId="b1" />)
    fireEvent.keyDown(document.body, { key: 'j', ...mod() })
    expect(document.activeElement).toBe(bar())
  })

  it('⌘J does nothing while a modal is open', () => {
    render(
      <>
        <BoardComposer boardId="b1" />
        <div role="dialog" aria-modal="true"><button type="button">In dialog</button></div>
      </>,
    )
    const inside = screen.getByRole('button', { name: 'In dialog' })
    inside.focus()
    const e = fireEvent.keyDown(document.body, { key: 'j', ...mod() })
    expect(document.activeElement).toBe(inside)
    expect(e).toBe(true) // not preventDefault-ed: the dialog keeps the key
  })

  it('Enter that confirms an IME composition does not send', async () => {
    render(<BoardComposer boardId="b1" />)
    type('かいぎ')
    await act(async () => { enter({ isComposing: true }) })
    await act(async () => { enter({ keyCode: 229 }) })
    expect(addCard).not.toHaveBeenCalled()
    expect(bar().value).toBe('かいぎ')
  })

  it('shows the ⌘J hint only while empty and unfocused', () => {
    render(<BoardComposer boardId="b1" />)
    const key = isMacPlatform() ? '⌘' : 'Ctrl'
    expect(screen.getByText(key)).toBeInTheDocument()
    fireEvent.focus(bar())
    expect(screen.queryByText(key)).toBeNull()
  })

  it('renders the selection slot in the row', () => {
    render(<BoardComposer boardId="b1" selectionSlot={<span>2 cards</span>} />)
    expect(screen.getByText('2 cards')).toBeInTheDocument()
  })
})

// Audit B16: @ People needs the board's members, which only the Share
// dialog used to load.
describe('mention members', () => {
  it('loads the board members on mount when none are cached', async () => {
    const { useBoardSharingStore } = await import('../store/boardSharingStore')
    const fetchBoardMembers = vi.fn()
    useBoardSharingStore.setState({ boardMembers: {}, fetchBoardMembers })
    render(<BoardComposer boardId="b1" />)
    expect(fetchBoardMembers).toHaveBeenCalledWith('b1')
  })

  it('uses a cached member list as is', async () => {
    const { useBoardSharingStore } = await import('../store/boardSharingStore')
    const fetchBoardMembers = vi.fn()
    useBoardSharingStore.setState({ boardMembers: { b1: [] }, fetchBoardMembers })
    render(<BoardComposer boardId="b1" />)
    expect(fetchBoardMembers).not.toHaveBeenCalled()
  })
})

// Better card adding (2026-12-18): a person or section picked from the @
// list assigns or places the card instead of making the line an ask.
describe('quick add with @ people and sections, and !priority', () => {
  const pickMention = async (typed) => {
    type(typed)
    await act(async () => { enter() }) // Enter picks the list's first row
  }

  beforeEach(async () => {
    const { useBoardSharingStore } = await import('../store/boardSharingStore')
    useBoardSharingStore.setState({
      boardMembers: { b1: [{ user_id: 'u1', profiles: { display_name: 'Sam' } }] },
      fetchBoardMembers: vi.fn(),
    })
  })

  it('adds the card to the picked section, without asking Kolumn', async () => {
    render(<BoardComposer boardId="b1" />)
    await pickMention('Write notes @Don')
    expect(bar().value).toBe('Write notes Done ')
    expect(screen.getByText('New card in Done')).toBeInTheDocument()
    await act(async () => { enter() })
    expect(runPillLoop).not.toHaveBeenCalled()
    expect(addCard).toHaveBeenCalledWith('b1', 'done', { title: 'Write notes', dueDate: null, labelSpecs: [] })
    expect(showToast.undoable).toHaveBeenCalledWith('Added to Done', expect.any(Function))
  })

  it('assigns the picked person and reads the priority', async () => {
    render(<BoardComposer boardId="b1" />)
    await pickMention('Fix login !high @Sa')
    expect(screen.getByText('New card in To do · High priority · @Sam')).toBeInTheDocument()
    await act(async () => { enter() })
    expect(runPillLoop).not.toHaveBeenCalled()
    expect(addCard).toHaveBeenCalledWith('b1', 'todo', { title: 'Fix login', dueDate: null, labelSpecs: [], priority: 'high', assignees: ['Sam'] })
  })

  it('paints the priority blue in the mirror', () => {
    render(<BoardComposer boardId="b1" />)
    type('Fix login !high')
    const mirror = document.querySelector('[data-composer-highlight]')
    expect([...mirror.querySelectorAll('[data-token="priority"]')].map((s) => s.textContent)).toEqual(['!high'])
  })

  it('says where several cards go when they go to different sections', async () => {
    render(<BoardComposer boardId="b1" />)
    await pickMention('milk, eggs @Don')
    expect(screen.getByText('2 new cards')).toBeInTheDocument()
    await act(async () => { enter() })
    expect(addCard).toHaveBeenNthCalledWith(1, 'b1', 'todo', { title: 'milk', dueDate: null, labelSpecs: [] })
    expect(addCard).toHaveBeenNthCalledWith(2, 'b1', 'done', { title: 'eggs', dueDate: null, labelSpecs: [] })
    expect(showToast.undoable).toHaveBeenCalledWith('Added 2 cards', expect.any(Function))
  })

  it('still asks Kolumn when a card is mentioned', async () => {
    useBoardStore.setState({ cards: { c1: { id: 'c1', board_id: 'b1', column_id: 'todo', title: 'Fix login' } } })
    render(<BoardComposer boardId="b1" />)
    await pickMention('Look at @Fix')
    expect(screen.getByText('Ask Kolumn')).toBeInTheDocument()
  })
})
