import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, act, renderHook, within, waitFor } from '@testing-library/react'

vi.mock('../lib/pillAgentLoop', () => ({ runPillLoop: vi.fn() }))
vi.mock('../lib/contextFiles', async (orig) => ({ ...(await orig()), uploadContextFile: vi.fn() }))
vi.mock('../utils/toast', () => ({
  showToast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}))

import BoardComposer from '../components/board/composer/BoardComposer'
import { runPillLoop } from '../lib/pillAgentLoop'
import { uploadContextFile } from '../lib/contextFiles'
import { showToast } from '../utils/toast'
import { useBoardStore } from '../store/boardStore'
import { useAuthStore } from '../store/authStore'
import { useCardSelection } from '../store/cardSelection'
import { useComposerContext } from '../store/composerContext'
import { useBoardSharingStore } from '../store/boardSharingStore'
import { useBoardDnd } from '../hooks/useBoardDnd'

const bar = () => screen.getByRole('textbox', { name: 'Board composer' })
const type = (text) => fireEvent.change(bar(), { target: { value: text } })
const key = (k, extra = {}) => fireEvent.keyDown(bar(), { key: k, ...extra })

const moveCardLocal = vi.fn()
const persistCardPositions = vi.fn()

beforeEach(() => {
  runPillLoop.mockReset()
  runPillLoop.mockResolvedValue({ finalText: 'Done', rows: [] })
  uploadContextFile.mockReset()
  Object.values(showToast).forEach((f) => f.mockReset())
  moveCardLocal.mockReset()
  persistCardPositions.mockReset()
  useAuthStore.setState({ markOnboardingStep: vi.fn() })
  useCardSelection.setState({ boardId: null, ids: [] })
  useComposerContext.setState({ boardId: null, ids: [] })
  useBoardSharingStore.setState({
    boardMembers: { b1: [{ user_id: 'u1', profiles: { display_name: 'Sam Ortega' } }] },
  })
  useBoardStore.setState({
    boards: { b1: { id: 'b1', name: 'Launch' } },
    columns: {
      todo: { id: 'todo', board_id: 'b1', title: 'To do', position: 0 },
      done: { id: 'done', board_id: 'b1', title: 'Done', position: 1 },
    },
    cards: {
      c1: { id: 'c1', board_id: 'b1', column_id: 'todo', position: 0, title: 'Set a due date', due_date: '2026-12-12' },
      c2: { id: 'c2', board_id: 'b1', column_id: 'done', position: 0, title: 'Try labels' },
    },
    labels: {},
    moveCardLocal,
    persistCardPositions,
  })
})
afterEach(cleanup)

describe('@ mentions', () => {
  it('@se lists the card with its section and date, and Enter inserts a mauve token', async () => {
    render(<BoardComposer boardId="b1" />)
    type('Move @se')
    const row = screen.getByRole('option', { name: /Set a due date/ })
    expect(row).toHaveTextContent('To do · Dec 12')
    key('Enter')
    expect(bar().value).toBe('Move Set a due date ')
    const mirror = document.querySelector('[data-composer-highlight]')
    expect(mirror.querySelector('[data-token="card"]').textContent).toBe('Set a due date')
    await act(async () => { key('Enter') })
    expect(runPillLoop.mock.calls[0][0].text).toBe('Move card "Set a due date"')
  })

  it('lists people and sections too, and Escape closes the list before anything else', () => {
    render(<BoardComposer boardId="b1" />)
    type('@')
    expect(screen.getByText('Sam Ortega')).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Done' })).toBeInTheDocument()
    useCardSelection.setState({ boardId: 'b1', ids: ['c1'] })
    key('Escape')
    expect(screen.queryByRole('listbox', { name: 'Mention' })).toBeNull()
    expect(bar().value).toBe('@')
    expect(useCardSelection.getState().ids).toEqual(['c1'])
  })

  it('after Escape the very next keystroke reopens the list', () => {
    render(<BoardComposer boardId="b1" />)
    type('@')
    key('Escape')
    expect(screen.queryByRole('listbox', { name: 'Mention' })).toBeNull()
    type('@s')
    expect(screen.getByRole('listbox', { name: 'Mention' })).toBeInTheDocument()
  })

  it('a mention ask recalled from Recent keeps its mention and stays an ask', async () => {
    const addCard = vi.fn()
    useBoardStore.setState({ addCard })
    render(<BoardComposer boardId="b1" />)
    type('@try')
    key('Enter')
    await act(async () => { key('Enter') })
    expect(runPillLoop.mock.calls[0][0].text).toBe('card "Try labels"')
    key('Escape') // put the answer away
    key('ArrowUp')
    fireEvent.click(screen.getByRole('menuitem', { name: 'Try labels' }))
    expect(document.querySelector('[data-token="card"]')).toHaveTextContent('Try labels')
    await act(async () => { key('Enter') })
    expect(runPillLoop).toHaveBeenCalledTimes(2)
    expect(runPillLoop.mock.calls[1][0].text).toBe('card "Try labels"')
    expect(addCard).not.toHaveBeenCalled()
  })

  it('a recalled ask drops a mention whose card is gone, and is still an ask', async () => {
    const addCard = vi.fn()
    useBoardStore.setState({ addCard })
    render(<BoardComposer boardId="b1" />)
    type('@set')
    key('Enter')
    await act(async () => { key('Enter') })
    key('Escape')
    act(() => useBoardStore.setState((s) => {
      const { c1: _gone, ...cards } = s.cards
      return { cards }
    }))
    key('ArrowUp')
    fireEvent.click(screen.getByRole('menuitem', { name: 'Set a due date' }))
    expect(document.querySelector('[data-token="card"]')).toBeNull()
    await act(async () => { key('Enter') })
    expect(runPillLoop.mock.calls[1][0].text).toBe('Set a due date')
    expect(addCard).not.toHaveBeenCalled()
  })

  it('with an answer showing, Escape closes an open @ list first', async () => {
    render(<BoardComposer boardId="b1" />)
    type('what is late?')
    await act(async () => { key('Enter') })
    expect(screen.getByRole('status')).toHaveTextContent('Done')
    fireEvent.click(screen.getByRole('button', { name: 'Mention' }))
    expect(screen.getByRole('listbox', { name: 'Mention' })).toBeInTheDocument()
    key('Escape')
    expect(screen.queryByRole('listbox', { name: 'Mention' })).toBeNull()
    expect(bar().value).toBe('@')
    // The answer went when the bar was written, not on this Escape.
    expect(screen.getByRole('status')).toHaveTextContent(/^$/)
  })

  it('only opens at the start or after whitespace', () => {
    render(<BoardComposer boardId="b1" />)
    type('mail@se')
    expect(screen.queryByRole('listbox', { name: 'Mention' })).toBeNull()
  })

  it('opening the mention panel closes an open Tools menu', () => {
    render(<BoardComposer boardId="b1" />)
    fireEvent.click(screen.getByRole('button', { name: /Tools/ }))
    expect(screen.getByText('Organize')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Mention' }))
    expect(screen.getByRole('button', { name: /Tools/ })).toHaveAttribute('aria-expanded', 'false')
    expect(bar().value).toBe('@')
    expect(screen.getByRole('listbox', { name: 'Mention' })).toBeInTheDocument()
  })
})

describe('context chips', () => {
  it('a selected card is a chip whose X deselects it, and the placeholder is singular for one', () => {
    // No due dates: nothing for the smart hint to say once the chip is gone.
    useBoardStore.setState({ cards: { ...useBoardStore.getState().cards, c1: { ...useBoardStore.getState().cards.c1, due_date: null } } })
    useCardSelection.setState({ boardId: 'b1', ids: ['c1'] })
    render(<BoardComposer boardId="b1" />)
    expect(bar()).toHaveAttribute('placeholder', 'Ask about this card')
    fireEvent.click(screen.getByRole('button', { name: 'Remove Set a due date' }))
    expect(useCardSelection.getState().ids).toEqual([])
    expect(bar()).toHaveAttribute('placeholder', 'Add a card, or ask Kolumn')
  })

  it('picked and dropped cards count together and go into the ask', async () => {
    useCardSelection.setState({ boardId: 'b1', ids: ['c1'] })
    useComposerContext.setState({ boardId: 'b1', ids: ['c2'] })
    render(<BoardComposer boardId="b1" />)
    expect(bar()).toHaveAttribute('placeholder', 'Ask about these 2 cards')
    type('which are late?')
    await act(async () => { key('Enter') })
    expect(runPillLoop.mock.calls[0][0].text).toBe('which are late? About these cards: "Set a due date", "Try labels".')
    expect(useComposerContext.getState().ids).toEqual([])
  })

  it('an ask that fails keeps the dropped cards for a retry; one that works spends them', async () => {
    useComposerContext.setState({ boardId: 'b1', ids: ['c2'] })
    runPillLoop.mockResolvedValueOnce({ error: 'boom' })
    render(<BoardComposer boardId="b1" />)
    type('which?')
    await act(async () => { key('Enter') })
    expect(useComposerContext.getState().ids).toEqual(['c2'])
    type('which?')
    await act(async () => { key('Enter') })
    expect(useComposerContext.getState().ids).toEqual([])
  })

  it('a dropped card chip is removed by its X without touching the selection', () => {
    useComposerContext.setState({ boardId: 'b1', ids: ['c2'] })
    render(<BoardComposer boardId="b1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Remove Try labels' }))
    expect(useComposerContext.getState().ids).toEqual([])
  })

  it('a picked file shows a spinner chip while it uploads, then its name, and its name joins the ask', async () => {
    let done
    uploadContextFile.mockReturnValue(new Promise((r) => { done = r }))
    render(<BoardComposer boardId="b1" />)
    const file = new File(['x'], 'brief.pdf', { type: 'application/pdf' })
    fireEvent.change(screen.getByTestId('composer-file-input'), { target: { files: [file] } })
    expect(uploadContextFile).toHaveBeenCalledWith(file, { boardId: 'b1' })
    expect(screen.getByLabelText('Loading')).toBeInTheDocument()
    await act(async () => { done({ ok: true, file: {} }) })
    expect(screen.queryByLabelText('Loading')).toBeNull()
    expect(screen.getByText('brief.pdf')).toBeInTheDocument()
    type('summarise')
    await act(async () => { key('Enter') })
    expect(runPillLoop.mock.calls[0][0].text).toBe('summarise Attached files: brief.pdf.')
    expect(screen.queryByText('brief.pdf')).toBeNull()
  })

  it('a failed upload toasts and removes the chip; a bad type never uploads', async () => {
    uploadContextFile.mockResolvedValue({ ok: false, error: new Error('x') })
    render(<BoardComposer boardId="b1" />)
    const input = screen.getByTestId('composer-file-input')
    fireEvent.change(input, { target: { files: [new File(['x'], 'a.pdf', { type: 'application/pdf' })] } })
    await waitFor(() => expect(showToast.error).toHaveBeenCalledWith('Couldn’t upload a.pdf'))
    expect(screen.queryByText('a.pdf')).toBeNull()
    fireEvent.change(input, { target: { files: [new File(['x'], 'a.exe', { type: 'application/x-msdownload' })] } })
    expect(uploadContextFile).toHaveBeenCalledTimes(1)
    expect(showToast.error).toHaveBeenCalledWith('a.exe isn’t a supported file type')
  })
})

describe('+ menu', () => {
  it('connector items say they are not connected and open the dialog', () => {
    render(<BoardComposer boardId="b1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Add to the board' }))
    fireEvent.click(screen.getByRole('menuitem', { name: /Add from connectors/ }))
    const gmail = screen.getByRole('menuitem', { name: /Gmail/ })
    expect(gmail).toHaveTextContent('Not connected yet')
    expect(screen.getByRole('menuitem', { name: /Google Drive/ })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /Google Calendar/ })).toBeInTheDocument()
    fireEvent.click(gmail)
    expect(screen.getByText('Gmail isn’t connected yet')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }))
    expect(screen.queryByText('Gmail isn’t connected yet')).toBeNull()
  })

  it('Board instructions still opens the instructions', () => {
    const onOpenInstructions = vi.fn()
    render(<BoardComposer boardId="b1" onOpenInstructions={onOpenInstructions} />)
    fireEvent.click(screen.getByRole('button', { name: 'Add to the board' }))
    fireEvent.click(screen.getByRole('menuitem', { name: /Board instructions/ }))
    expect(onOpenInstructions).toHaveBeenCalled()
  })
})

describe('drop on the bar', () => {
  const setup = () => renderHook(() => useBoardDnd({ boardId: 'b1', boardColumns: [] })).result.current.dndContextProps

  it('adds the card to the composer context and never moves it', () => {
    const props = setup()
    act(() => props.onDragStart({ active: { id: 'c1' } }))
    act(() => props.onDragEnd({ active: { id: 'c1' }, over: { id: 'composer-drop' } }))
    expect(useComposerContext.getState()).toMatchObject({ boardId: 'b1', ids: ['c1'] })
    expect(persistCardPositions).not.toHaveBeenCalled()
    expect(moveCardLocal).not.toHaveBeenCalled()
  })

  it('puts back a card carried over another section on the way', () => {
    const props = setup()
    act(() => props.onDragStart({ active: { id: 'c1' } }))
    act(() => useBoardStore.setState((s) => ({ cards: { ...s.cards, c1: { ...s.cards.c1, column_id: 'done', position: 1 } } })))
    act(() => props.onDragEnd({ active: { id: 'c1' }, over: { id: 'composer-drop' } }))
    expect(moveCardLocal).toHaveBeenCalledWith('b1', 'done', 'todo', 1, 0)
    expect(persistCardPositions).not.toHaveBeenCalled()
  })

  it('restores a carried card to its own index even when positions have gaps', () => {
    useBoardStore.setState({
      cards: {
        a: { id: 'a', board_id: 'b1', column_id: 'todo', position: 0, title: 'A' },
        b: { id: 'b', board_id: 'b1', column_id: 'todo', position: 3, title: 'B' },
        c: { id: 'c', board_id: 'b1', column_id: 'todo', position: 7, title: 'C' },
      },
    })
    const props = setup()
    act(() => props.onDragStart({ active: { id: 'b' } }))
    act(() => useBoardStore.setState((s) => ({ cards: { ...s.cards, b: { ...s.cards.b, column_id: 'done', position: 0 } } })))
    act(() => props.onDragEnd({ active: { id: 'b' }, over: { id: 'composer-drop' } }))
    expect(moveCardLocal).toHaveBeenCalledWith('b1', 'done', 'todo', 0, 1)
  })

  it('the composer bar is never a fallback hit: only a pointer inside it drops there', () => {
    const props = setup()
    const rect = { top: 0, left: 0, right: 100, bottom: 100, width: 100, height: 100 }
    const out = props.collisionDetection({
      active: { id: 'c1' },
      collisionRect: rect,
      droppableRects: new Map([['composer-drop', rect]]),
      droppableContainers: [{ id: 'composer-drop', disabled: false, rect: { current: rect } }],
      pointerCoordinates: null,
    })
    expect(out).toEqual([])
  })

  it('the bar shows the chip for the dropped card', () => {
    useComposerContext.setState({ boardId: 'b1', ids: ['c1'] })
    render(<BoardComposer boardId="b1" />)
    expect(within(document.querySelector('[data-composer-chips]')).getByText('Set a due date')).toBeInTheDocument()
  })
})
