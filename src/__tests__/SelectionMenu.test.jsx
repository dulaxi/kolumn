import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react'

import SelectionMenu from '../components/board/composer/SelectionMenu'
import { useBoardStore } from '../store/boardStore'
import { useBoardSharingStore } from '../store/boardSharingStore'
import { useCardSelection } from '../store/cardSelection'
import { showToast } from '../utils/toast'

vi.mock('../utils/toast', () => ({
  showToast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warn: vi.fn(), undoable: vi.fn() },
}))

const card = (id) => ({ id, board_id: 'b1', column_id: 'col1', position: 0, title: id, assignees: [] })

let updateCard
let addLabelToCard

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 11, 10, 0, 0) })
  // Model the real store: an optimistic write lands in state, then resolves.
  updateCard = vi.fn(async (id, patch) => {
    useBoardStore.setState((s) => ({ cards: { ...s.cards, [id]: { ...s.cards[id], ...patch } } }))
  })
  addLabelToCard = vi.fn(async (id) => {
    useBoardStore.setState((s) => ({ cardLabels: { ...s.cardLabels, [id]: new Set([...(s.cardLabels[id] || []), 'l1']) } }))
  })
  useBoardStore.setState({
    cards: { c1: card('c1'), c2: card('c2') },
    labels: { l1: { id: 'l1', board_id: 'b1', text: 'urgent', color: 'red' } },
    cardLabels: { c1: new Set(['l1']) },
    updateCard,
    addLabelToCard,
  })
  useBoardSharingStore.setState({
    boardMembers: {
      b1: [{ user_id: 'u1', profiles: { display_name: 'Sam Ortega', email: 'sam@x.io' } }],
    },
  })
  useCardSelection.setState({ boardId: 'b1', ids: ['c1', 'c2'] })
  showToast.success.mockClear()
  showToast.undoable.mockClear()
  showToast.error.mockClear()
})
afterEach(() => { cleanup(); vi.useRealTimers() })

const openMenu = () => fireEvent.click(screen.getByRole('button', { name: /2 cards/ }))
const openSub = (name) => fireEvent.click(screen.getByRole('menuitem', { name }))

describe('SelectionMenu', () => {
  it('renders nothing with no selection', () => {
    useCardSelection.setState({ boardId: null, ids: [] })
    const { container } = render(<SelectionMenu boardId="b1" />)
    expect(container).toBeEmptyDOMElement()
  })

  it('shows the count', () => {
    render(<SelectionMenu boardId="b1" />)
    expect(screen.getByRole('button', { name: /2 cards/ })).toBeInTheDocument()
  })

  it('its caret is a 16px secondary CaretDown with no icon exemption', () => {
    render(<SelectionMenu boardId="b1" />)
    const caret = screen.getByRole('button', { name: /2 cards/ }).querySelector('svg')
    expect(caret.getAttribute('width')).toBe('16')
    expect(caret.hasAttribute('data-icon-exempt')).toBe(false)
    expect(caret.getAttribute('class')).toContain('opacity-60')
  })

  it('sets a due date on every selected card', async () => {
    render(<SelectionMenu boardId="b1" />)
    openMenu()
    openSub('Set due date')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Tomorrow' }))
    await waitFor(() => expect(updateCard).toHaveBeenCalledTimes(2))
    expect(updateCard).toHaveBeenCalledWith('c1', { due_date: '2026-12-12' })
    expect(updateCard).toHaveBeenCalledWith('c2', { due_date: '2026-12-12' })
    await waitFor(() => expect(showToast.undoable).toHaveBeenCalledWith('Updated 2 cards', expect.any(Function)))
    expect(useCardSelection.getState().ids).toEqual(['c1', 'c2'])
  })

  it('assigns a member', async () => {
    render(<SelectionMenu boardId="b1" />)
    openMenu()
    openSub('Assign')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Sam Ortega' }))
    await waitFor(() => expect(updateCard).toHaveBeenCalledTimes(2))
    expect(updateCard).toHaveBeenCalledWith('c1', { assignees: ['Sam Ortega'], assignee_name: 'Sam Ortega' })
  })

  it('skips cards that already have the label', async () => {
    render(<SelectionMenu boardId="b1" />)
    openMenu()
    openSub('Label')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'urgent' }))
    await waitFor(() => expect(addLabelToCard).toHaveBeenCalledTimes(1))
    expect(addLabelToCard).toHaveBeenCalledWith('c2', 'urgent', 'red')
  })

  it('shows no success toast when the store rolls every write back', async () => {
    updateCard.mockImplementation(async () => {})
    render(<SelectionMenu boardId="b1" />)
    openMenu()
    openSub('Set due date')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Tomorrow' }))
    await waitFor(() => expect(updateCard).toHaveBeenCalledTimes(2))
    await new Promise((r) => setTimeout(r, 0))
    expect(showToast.undoable).not.toHaveBeenCalled()
  })

  it('counts only the cards that changed', async () => {
    updateCard.mockImplementationOnce(async () => {})
    render(<SelectionMenu boardId="b1" />)
    openMenu()
    openSub('Set due date')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Tomorrow' }))
    await waitFor(() => expect(showToast.undoable).toHaveBeenCalledWith('Updated 1 card', expect.any(Function)))
  })

  it('Undo puts back each card’s previous due date', async () => {
    useBoardStore.setState((s) => ({ cards: { ...s.cards, c1: { ...s.cards.c1, due_date: '2026-12-20' } } }))
    render(<SelectionMenu boardId="b1" />)
    openMenu()
    openSub('Set due date')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Tomorrow' }))
    await waitFor(() => expect(showToast.undoable).toHaveBeenCalled())
    updateCard.mockClear()
    await showToast.undoable.mock.calls[0][1]()
    expect(updateCard).toHaveBeenCalledWith('c1', { due_date: '2026-12-20' })
    expect(updateCard).toHaveBeenCalledWith('c2', { due_date: null })
  })

  it('Undo still restores when the store echoes the date as timestamptz', async () => {
    render(<SelectionMenu boardId="b1" />)
    openMenu()
    openSub('Set due date')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Tomorrow' }))
    await waitFor(() => expect(showToast.undoable).toHaveBeenCalled())
    useBoardStore.setState((s) => ({ cards: { ...s.cards, c1: { ...s.cards.c1, due_date: '2026-12-12T00:00:00+00:00' } } }))
    updateCard.mockClear()
    await showToast.undoable.mock.calls[0][1]()
    expect(updateCard).toHaveBeenCalledWith('c1', { due_date: null })
  })

  it('Undo keeps a date the user changed by hand since', async () => {
    render(<SelectionMenu boardId="b1" />)
    openMenu()
    openSub('Set due date')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Tomorrow' }))
    await waitFor(() => expect(showToast.undoable).toHaveBeenCalled())
    useBoardStore.setState((s) => ({ cards: { ...s.cards, c1: { ...s.cards.c1, due_date: '2026-12-31' } } }))
    updateCard.mockClear()
    await showToast.undoable.mock.calls[0][1]()
    expect(updateCard).toHaveBeenCalledTimes(1)
    expect(updateCard).toHaveBeenCalledWith('c2', { due_date: null })
    expect(useBoardStore.getState().cards.c1.due_date).toBe('2026-12-31')
  })

  it('Undo takes the added label off again', async () => {
    const removeLabelFromCard = vi.fn()
    useBoardStore.setState({ removeLabelFromCard })
    render(<SelectionMenu boardId="b1" />)
    openMenu()
    openSub('Label')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'urgent' }))
    await waitFor(() => expect(showToast.undoable).toHaveBeenCalledWith('Updated 1 card', expect.any(Function)))
    showToast.undoable.mock.calls[0][1]()
    expect(removeLabelFromCard).toHaveBeenCalledWith('c2', 'l1')
    expect(removeLabelFromCard).toHaveBeenCalledTimes(1)
  })

  it('shows no toast when every card already has the label', async () => {
    useBoardStore.setState({ cardLabels: { c1: new Set(['l1']), c2: new Set(['l1']) } })
    render(<SelectionMenu boardId="b1" />)
    openMenu()
    openSub('Label')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'urgent' }))
    await new Promise((r) => setTimeout(r, 0))
    expect(addLabelToCard).not.toHaveBeenCalled()
    expect(showToast.undoable).not.toHaveBeenCalled()
  })

  it('clears the selection', () => {
    render(<SelectionMenu boardId="b1" />)
    openMenu()
    fireEvent.click(screen.getByRole('menuitem', { name: 'Clear selection' }))
    expect(useCardSelection.getState().ids).toEqual([])
  })
})
