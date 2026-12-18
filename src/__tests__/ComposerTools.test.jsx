import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, act, within } from '@testing-library/react'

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
import { useSettingsStore, migrateSettingsState } from '../store/settingsStore'

const bar = () => screen.getByRole('textbox', { name: 'Board composer' })
const type = (text) => fireEvent.change(bar(), { target: { value: text } })
const key = (el, k, extra = {}) => fireEvent.keyDown(el, { key: k, ...extra })

beforeEach(() => {
  runPillLoop.mockReset()
  runPillLoop.mockResolvedValue({ finalText: 'Done', rows: [] })
  useAuthStore.setState({ markOnboardingStep: vi.fn() })
  useCardSelection.setState({ boardId: null, ids: [] })
  useSettingsStore.setState({ userTools: [] })
  useBoardStore.setState({
    boards: { b1: { id: 'b1', name: 'Launch' } },
    columns: {
      todo: { id: 'todo', board_id: 'b1', title: 'To do', position: 0 },
      done: { id: 'done', board_id: 'b1', title: 'Done', position: 1 },
    },
    cards: { c1: { id: 'c1', board_id: 'b1', title: 'Write brief' } },
    labels: {},
  })
})
afterEach(cleanup)

const openTools = () => fireEvent.click(screen.getByRole('button', { name: /Tools/ }))

describe('Tools menu', () => {
  it('lists the catalog groups with their commands', () => {
    render(<BoardComposer boardId="b1" />)
    openTools()
    for (const g of ['Organize', 'Plan', 'Report']) expect(screen.getByText(g)).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /Sort cards/ })).toHaveTextContent('/sort')
    expect(screen.queryByText('Your tools')).toBeNull()
  })

  it('a tool with blanks opens the form; changing the field then Enter runs it on the board, no AI', async () => {
    const persistCardPositions = vi.fn()
    showToast.undoable.mockClear()
    useBoardStore.setState({
      cards: {
        a: { id: 'a', board_id: 'b1', column_id: 'todo', position: 0, title: 'Write brief', priority: 'low' },
        b: { id: 'b', board_id: 'b1', column_id: 'todo', position: 1, title: 'Fix login', priority: 'high' },
      },
      persistCardPositions,
    })
    render(<BoardComposer boardId="b1" />)
    openTools()
    fireEvent.click(screen.getByRole('menuitem', { name: /Sort cards/ }))
    const form = screen.getByRole('group', { name: /Sort cards command/ })
    expect(within(form).getByText('/sort')).toBeInTheDocument()
    expect(within(form).getByText('To do')).toBeInTheDocument()
    expect(within(form).getByText('by')).toBeInTheDocument()
    fireEvent.click(within(form).getByRole('button', { name: /Due date/ }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Priority' }))
    await act(async () => { key(form, 'Enter') })
    expect(runPillLoop).not.toHaveBeenCalled()
    const { cards } = useBoardStore.getState()
    expect([cards.b.position, cards.a.position]).toEqual([0, 1])
    expect(persistCardPositions).toHaveBeenCalledWith(expect.arrayContaining(['a', 'b']))
    expect(showToast.undoable).toHaveBeenCalledWith('Sorted To do by priority', expect.any(Function))
    act(() => showToast.undoable.mock.calls[0][1]()) // Undo
    expect([useBoardStore.getState().cards.a.position, useBoardStore.getState().cards.b.position]).toEqual([0, 1])
  })

  it('/group by label keeps every section and puts same-label cards together, no AI', async () => {
    showToast.undoable.mockClear()
    useBoardStore.setState({
      cards: {
        a: { id: 'a', board_id: 'b1', column_id: 'todo', position: 0, title: 'Call' },
        b: { id: 'b', board_id: 'b1', column_id: 'todo', position: 1, title: 'Logo' },
        c: { id: 'c', board_id: 'b1', column_id: 'todo', position: 2, title: 'Email' },
        d: { id: 'd', board_id: 'b1', column_id: 'done', position: 0, title: 'Old' },
      },
      labels: { l1: { id: 'l1', board_id: 'b1', text: 'Sales' }, l2: { id: 'l2', board_id: 'b1', text: 'Design' } },
      cardLabels: { a: new Set(['l1']), b: new Set(['l2']), c: new Set(['l1']) },
      persistCardPositions: vi.fn(),
    })
    render(<BoardComposer boardId="b1" />)
    openTools()
    fireEvent.click(screen.getByRole('menuitem', { name: /Group cards/ }))
    const form = screen.getByRole('group', { name: /Group cards command/ })
    expect(within(form).getByText('Label')).toBeInTheDocument() // the form starts on Label
    await act(async () => { key(form, 'Enter') })
    expect(runPillLoop).not.toHaveBeenCalled()
    const { cards } = useBoardStore.getState()
    expect(['a', 'c', 'b'].map((id) => cards[id].position)).toEqual([0, 1, 2])
    expect(cards.d).toMatchObject({ column_id: 'done', position: 0 })
    expect(showToast.undoable).toHaveBeenCalledWith('Grouped cards by label', expect.any(Function))
  })

  it('Escape and Backspace leave command mode', () => {
    render(<BoardComposer boardId="b1" />)
    openTools()
    fireEvent.click(screen.getByRole('menuitem', { name: /Sort cards/ }))
    key(screen.getByRole('group'), 'Escape')
    expect(screen.queryByRole('group')).toBeNull()
    expect(bar()).toBeInTheDocument()
  })

  it('Backspace on the form leaves command mode', () => {
    render(<BoardComposer boardId="b1" />)
    openTools()
    fireEvent.click(screen.getByRole('menuitem', { name: /Sort cards/ }))
    key(screen.getByRole('group'), 'Backspace')
    expect(screen.queryByRole('group')).toBeNull()
  })

  it('Escape and Enter work from a focused blank button, and the trailing words show', async () => {
    render(<BoardComposer boardId="b1" />)
    openTools()
    fireEvent.click(screen.getByRole('menuitem', { name: /Sort cards/ }))
    const form = screen.getByRole('group')
    expect(within(form).getByText('soonest first')).toBeInTheDocument()
    showToast.info.mockClear()
    await act(async () => { key(within(form).getByRole('button', { name: /Due date/ }), 'Enter') })
    expect(runPillLoop).not.toHaveBeenCalled()
    expect(showToast.info).toHaveBeenCalledWith('To do is already in that order')
    openTools()
    fireEvent.click(screen.getByRole('menuitem', { name: /Sort cards/ }))
    key(within(screen.getByRole('group')).getByRole('button', { name: /Due date/ }), 'Escape')
    expect(screen.queryByRole('group')).toBeNull()
  })

  it('remembers the short command form, not the expanded prompt', async () => {
    render(<BoardComposer boardId="b1" />)
    openTools()
    fireEvent.click(screen.getByRole('menuitem', { name: /Sort cards/ }))
    await act(async () => { key(screen.getByRole('group'), 'Enter') })
    key(bar(), 'ArrowUp')
    expect(screen.getByRole('menuitem', { name: '/sort To do by Due date' })).toBeInTheDocument()
  })

  it('recalling a command from Recent re-enters its form and Enter runs it, no card made', async () => {
    const addCard = vi.fn()
    showToast.info.mockClear()
    useBoardStore.setState({
      addCard,
      persistCardPositions: vi.fn(),
      cards: {
        a: { id: 'a', board_id: 'b1', column_id: 'todo', position: 0, title: 'Write brief', priority: 'low' },
        b: { id: 'b', board_id: 'b1', column_id: 'todo', position: 1, title: 'Fix login', priority: 'high' },
      },
    })
    render(<BoardComposer boardId="b1" />)
    openTools()
    fireEvent.click(screen.getByRole('menuitem', { name: /Sort cards/ }))
    fireEvent.click(within(screen.getByRole('group')).getByRole('button', { name: /Due date/ }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Priority' }))
    await act(async () => { key(screen.getByRole('group'), 'Enter') })
    runPillLoop.mockClear()
    key(bar(), 'ArrowUp')
    fireEvent.click(screen.getByRole('menuitem', { name: '/sort To do by Priority' }))
    const form = screen.getByRole('group', { name: /Sort cards command/ })
    expect(within(form).getByText('Priority')).toBeInTheDocument()
    await act(async () => { key(form, 'Enter') })
    expect(runPillLoop).not.toHaveBeenCalled()
    expect(showToast.info).toHaveBeenCalledWith('To do is already in that order')
    expect(addCard).not.toHaveBeenCalled()
  })

  it('a recalled section that is gone is cleared, so its list opens instead', async () => {
    render(<BoardComposer boardId="b1" />)
    openTools()
    fireEvent.click(screen.getByRole('menuitem', { name: /Sort cards/ }))
    fireEvent.click(within(screen.getByRole('group')).getByRole('button', { name: /To do/ }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Done' }))
    await act(async () => { key(screen.getByRole('group'), 'Enter') })
    act(() => useBoardStore.setState((s) => {
      const { done: _gone, ...columns } = s.columns
      return { columns }
    }))
    key(bar(), 'ArrowUp')
    fireEvent.click(screen.getByRole('menuitem', { name: '/sort Done by Due date' }))
    const form = screen.getByRole('group', { name: /Sort cards command/ })
    expect(within(form).getByRole('button', { name: /Choose a section/ })).toHaveAttribute('aria-expanded', 'true')
    expect(within(form).getByText('Due date')).toBeInTheDocument()
    runPillLoop.mockClear()
    await act(async () => { key(form, 'Enter') })
    expect(runPillLoop).not.toHaveBeenCalled()
  })

  it('Tools and + are disabled while a run is in progress', async () => {
    let resolve
    runPillLoop.mockImplementationOnce(() => new Promise((r) => { resolve = r }))
    render(<BoardComposer boardId="b1" />)
    type('what is late?')
    await act(async () => { key(bar(), 'Enter') })
    expect(screen.getByRole('button', { name: /Tools/ })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Add to the board' })).toBeDisabled()
    await act(async () => { resolve({ finalText: '', rows: [] }) })
    expect(screen.getByRole('button', { name: /Tools/ })).not.toBeDisabled()
    expect(screen.getByRole('button', { name: 'Add to the board' })).not.toBeDisabled()
  })

  it('recalling a no-blank command puts it back as a token', async () => {
    render(<BoardComposer boardId="b1" />)
    openTools()
    fireEvent.click(screen.getByRole('menuitem', { name: /Triage overdue/ }))
    await act(async () => { key(bar(), 'Enter') })
    key(bar(), 'ArrowUp')
    fireEvent.click(screen.getByRole('menuitem', { name: '/triage' }))
    expect(bar().value).toBe('/triage ')
    expect(document.querySelector('[data-token="command"]')).toHaveTextContent('/triage')
  })

  it('picking a no-blank tool while in command mode swaps to it', () => {
    render(<BoardComposer boardId="b1" />)
    openTools()
    fireEvent.click(screen.getByRole('menuitem', { name: /Sort cards/ }))
    openTools()
    fireEvent.click(screen.getByRole('menuitem', { name: /Triage overdue/ }))
    expect(screen.queryByRole('group')).toBeNull()
    expect(bar().value).toBe('/triage ')
  })

  it('switching tools in command mode re-opens the card list', () => {
    render(<BoardComposer boardId="b1" />)
    openTools()
    fireEvent.click(screen.getByRole('menuitem', { name: /Sort cards/ }))
    openTools()
    fireEvent.click(screen.getByRole('menuitem', { name: /Break down a card/ }))
    expect(screen.getByRole('group', { name: /Break down a card command/ })).toBeInTheDocument()
    expect(screen.getByRole('menuitemradio', { name: 'Write brief' })).toBeInTheDocument()
  })

  it('a card blank has no default: Enter does nothing until a card is chosen', async () => {
    render(<BoardComposer boardId="b1" />)
    openTools()
    fireEvent.click(screen.getByRole('menuitem', { name: /Break down a card/ }))
    const form = screen.getByRole('group')
    await act(async () => { key(form, 'Enter') })
    expect(runPillLoop).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Write brief' }))
    await act(async () => { key(screen.getByRole('group'), 'Enter') })
    expect(runPillLoop.mock.calls[0][0].text).toContain('"Write brief"')
  })

  it('a tool without blanks puts its command in the bar as a blue token', async () => {
    render(<BoardComposer boardId="b1" />)
    openTools()
    fireEvent.click(screen.getByRole('menuitem', { name: /Triage overdue/ }))
    expect(bar().value).toBe('/triage ')
    expect(document.querySelector('[data-token="command"]')).toHaveTextContent('/triage')
    await act(async () => { key(bar(), 'Enter') })
    expect(runPillLoop.mock.calls[0][0].text).toContain('Triage overdue cards')
  })

  it('Backspace after the token removes all of it', () => {
    render(<BoardComposer boardId="b1" />)
    openTools()
    fireEvent.click(screen.getByRole('menuitem', { name: /Triage overdue/ }))
    bar().setSelectionRange(8, 8)
    key(bar(), 'Backspace')
    expect(bar().value).toBe('')
  })
})

describe('slash commands', () => {
  it('/tr filters to Triage first; Enter puts /triage in the bar', () => {
    render(<BoardComposer boardId="b1" />)
    type('/tr')
    const list = screen.getByRole('listbox', { name: 'Tools' })
    const rows = within(list).getAllByRole('option')
    expect(rows[0]).toHaveTextContent('Triage overdue')
    expect(rows[0]).toHaveAttribute('aria-selected', 'true')
    expect(document.querySelector('[data-token="command"]')).toHaveTextContent('/tr')
    key(bar(), 'Enter')
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(bar().value).toBe('/triage ')
    expect(runPillLoop).not.toHaveBeenCalled()
  })

  it('arrows move, Tab fills in, Escape closes only the list', () => {
    render(<BoardComposer boardId="b1" />)
    type('/')
    key(bar(), 'ArrowDown')
    expect(within(screen.getByRole('listbox')).getAllByRole('option')[1]).toHaveAttribute('aria-selected', 'true')
    key(bar(), 'Escape')
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(bar().value).toBe('/')
    type('/sor')
    key(bar(), 'Tab')
    expect(screen.getByRole('group', { name: /Sort cards command/ })).toBeInTheDocument()
  })

  // The "/week" lead (audit 2026-12-12): a typed exact command is the command.
  it('a space after an exact typed command picks it as a token', () => {
    const addCard = vi.fn()
    showToast.info.mockClear()
    useBoardStore.setState({
      addCard,
      persistCardPositions: vi.fn(),
      cards: {
        a: { id: 'a', board_id: 'b1', column_id: 'todo', position: 0, title: 'Write brief', priority: 'low' },
        b: { id: 'b', board_id: 'b1', column_id: 'todo', position: 1, title: 'Fix login', priority: 'high' },
      },
    })
    render(<BoardComposer boardId="b1" />)
    type('/week')
    bar().setSelectionRange(5, 5)
    key(bar(), ' ')
    expect(bar().value).toBe('/week ')
    expect(document.querySelector('[data-token="command"]')).toHaveTextContent('/week')
    expect(addCard).not.toHaveBeenCalled()
  })

  it('Enter on "/week " (list already closed) picks the command, not a card', async () => {
    const addCard = vi.fn()
    showToast.info.mockClear()
    useBoardStore.setState({
      addCard,
      persistCardPositions: vi.fn(),
      cards: {
        a: { id: 'a', board_id: 'b1', column_id: 'todo', position: 0, title: 'Write brief', priority: 'low' },
        b: { id: 'b', board_id: 'b1', column_id: 'todo', position: 1, title: 'Fix login', priority: 'high' },
      },
    })
    render(<BoardComposer boardId="b1" />)
    type('/week ')
    expect(screen.queryByRole('listbox')).toBeNull()
    await act(async () => { key(bar(), 'Enter') })
    expect(addCard).not.toHaveBeenCalled()
    expect(document.querySelector('[data-token="command"]')).toHaveTextContent('/week')
    await act(async () => { key(bar(), 'Enter') })
    expect(runPillLoop).toHaveBeenCalledTimes(1)
    expect(addCard).not.toHaveBeenCalled()
  })

  it('a typed command matches your own tools too', () => {
    useSettingsStore.setState({ userTools: [{ cmd: '/recap', label: 'Recap', hint: '', icon: 'Star', blanks: [], prompt: 'Recap' }] })
    render(<BoardComposer boardId="b1" />)
    type('/recap ')
    key(bar(), 'Enter')
    expect(document.querySelector('[data-token="command"]')).toHaveTextContent('/recap')
  })

  it('a space after a non-command slash word is just a space', () => {
    render(<BoardComposer boardId="b1" />)
    type('/wee')
    bar().setSelectionRange(4, 4)
    key(bar(), ' ')
    // Not picked: the list is still open on the partial word.
    expect(screen.getByRole('listbox', { name: 'Tools' })).toBeInTheDocument()
    expect(bar().value).toBe('/wee')
  })

  it('opens only while no other overlay is', () => {
    render(<BoardComposer boardId="b1" />)
    type('/s')
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    openTools()
    expect(screen.queryByRole('listbox')).toBeNull()
  })
})

describe('your own tools', () => {
  const create = () => {
    openTools()
    fireEvent.click(screen.getByRole('menuitem', { name: /Create a tool/ }))
  }

  it('saves to the settings store and lists under Your tools', () => {
    render(<BoardComposer boardId="b1" />)
    create()
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Monday kickoff' } })
    fireEvent.change(screen.getByLabelText('Command'), { target: { value: 'Kick Off!' } })
    expect(screen.getByLabelText('Command').value).toBe('/kickoff')
    fireEvent.change(screen.getByLabelText('Prompt'), { target: { value: 'Pull the week together' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(useSettingsStore.getState().userTools).toEqual([
      { cmd: '/kickoff', label: 'Monday kickoff', hint: 'Pull the week together', icon: 'ChatCircleText', blanks: [], prompt: 'Pull the week together' },
    ])
    openTools()
    expect(screen.getByText('Your tools')).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /Monday kickoff/ })).toHaveTextContent('/kickoff')
  })

  it('each of your tools has a Delete that removes it', () => {
    const mine = { cmd: '/kickoff', label: 'Monday kickoff', hint: 'x', icon: 'ChatCircleText', blanks: [], prompt: 'x' }
    useSettingsStore.setState({ userTools: [mine, { ...mine, cmd: '/wrap', label: 'Friday wrap' }] })
    render(<BoardComposer boardId="b1" />)
    openTools()
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete /kickoff' }))
    expect(useSettingsStore.getState().userTools.map((t) => t.cmd)).toEqual(['/wrap'])
    expect(screen.queryByRole('menuitem', { name: /Monday kickoff/ })).toBeNull()
    expect(screen.getByRole('menuitem', { name: /Friday wrap/ })).toBeInTheDocument()
    // Catalog tools have no Delete.
    expect(screen.queryByRole('menuitem', { name: 'Delete /sort' })).toBeNull()
  })

  it('Delete is red on hover, toasts with Undo that restores the tool in place, and moves focus on', () => {
    showToast.undoable.mockClear()
    const mine = { cmd: '/kickoff', label: 'Monday kickoff', hint: 'x', icon: 'ChatCircleText', blanks: [], prompt: 'x' }
    useSettingsStore.setState({ userTools: [mine, { ...mine, cmd: '/wrap', label: 'Friday wrap' }] })
    render(<BoardComposer boardId="b1" />)
    openTools()
    const trash = screen.getByRole('menuitem', { name: 'Delete /kickoff' })
    expect(trash.className).toContain('hover:text-[var(--text-danger)]')
    trash.focus()
    fireEvent.click(trash)
    // Focus lands on the row that took the deleted one's place.
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: /Friday wrap/ }))
    expect(showToast.undoable).toHaveBeenCalledTimes(1)
    const [message, undo] = showToast.undoable.mock.calls[0]
    expect(message).toBe('Deleted /kickoff')
    act(() => undo())
    expect(useSettingsStore.getState().userTools.map((t) => t.cmd)).toEqual(['/kickoff', '/wrap'])
    // Undo twice (or after re-creating it) never duplicates the tool.
    act(() => undo())
    expect(useSettingsStore.getState().userTools.map((t) => t.cmd)).toEqual(['/kickoff', '/wrap'])
  })

  it('deleting the last of your tools moves focus to Create a tool', () => {
    const mine = { cmd: '/kickoff', label: 'Monday kickoff', hint: 'x', icon: 'ChatCircleText', blanks: [], prompt: 'x' }
    useSettingsStore.setState({ userTools: [mine] })
    render(<BoardComposer boardId="b1" />)
    openTools()
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete /kickoff' }))
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: /Create a tool/ }))
  })

  it('a taken command shows the field error and blocks Save', () => {
    render(<BoardComposer boardId="b1" />)
    create()
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Mine' } })
    fireEvent.change(screen.getByLabelText('Command'), { target: { value: 'sort' } })
    fireEvent.change(screen.getByLabelText('Prompt'), { target: { value: 'x' } })
    expect(screen.getByText('That command is already taken')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
  })
})

describe('settings migration', () => {
  it('gives old persisted state userTools: []', () => {
    expect(migrateSettingsState({ theme: 'dark', pins: [] }, 3).userTools).toEqual([])
    expect(migrateSettingsState({ userTools: [{ cmd: '/a' }] }, 3).userTools).toEqual([{ cmd: '/a' }])
  })

  it('gives v4 state the composer scope and mode defaults, keeping saved ones', () => {
    const v4 = migrateSettingsState({ userTools: [] }, 4)
    expect(v4.composerScope).toBe('board')
    expect(v4.composerMode).toBe('auto')
    expect(migrateSettingsState({ composerMode: 'ask' }, 4).composerMode).toBe('ask')
  })
})
