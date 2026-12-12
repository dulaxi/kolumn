import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, renderHook, screen, fireEvent, cleanup, act } from '@testing-library/react'

vi.mock('../lib/pillAgentLoop', () => ({ runPillLoop: vi.fn() }))
vi.mock('../utils/toast', () => ({
  showToast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), undoable: vi.fn() },
}))

import useAgentRun from '../components/board/composer/useAgentRun'
import BoardComposer from '../components/board/composer/BoardComposer'
import { runPillLoop } from '../lib/pillAgentLoop'
import { showToast } from '../utils/toast'
import { useBoardStore } from '../store/boardStore'
import { useAuthStore } from '../store/authStore'
import { useCardSelection } from '../store/cardSelection'
import { useComposerMarks } from '../store/composerMarks'
import { useSettingsStore } from '../store/settingsStore'

const card = (id, title, extra = {}) => ({ id, board_id: 'b1', column_id: 'todo', position: 0, title, due_date: null, assignees: [], ...extra })
const marks = () => useComposerMarks.getState().marks
const patch = (id, fields) => useBoardStore.setState((s) => ({ cards: { ...s.cards, [id]: { ...s.cards[id], ...fields } } }))

let updateCard
let deleteCard
let resolveRun

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 11, 10, 0))
  runPillLoop.mockReset()
  runPillLoop.mockImplementation(() => new Promise((r) => { resolveRun = r }))
  Object.values(showToast).forEach((f) => f.mockReset())
  updateCard = vi.fn(async (id, fields) => patch(id, fields))
  deleteCard = vi.fn(async () => {})
  useAuthStore.setState({ markOnboardingStep: vi.fn() })
  useCardSelection.setState({ boardId: null, ids: [] })
  useComposerMarks.setState({ marks: {} })
  useSettingsStore.setState({ composerScope: 'board', composerMode: 'auto' })
  useBoardStore.setState({
    boards: { b1: { id: 'b1', name: 'Launch' } },
    columns: { todo: { id: 'todo', board_id: 'b1', title: 'To do', position: 0 } },
    cards: { c1: card('c1', 'Alpha', { due_date: '2026-12-20' }), c2: card('c2', 'Beta') },
    labels: {},
    cardLabels: {},
    updateCard,
    deleteCard,
  })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('useAgentRun', () => {
  it('rings the cards a run changes, then clears the rings', async () => {
    const { result } = renderHook(() => useAgentRun('b1'))
    let done
    act(() => { done = result.current.run('sort it', 'Working') })
    expect(result.current.state).toBe('running')
    act(() => patch('c1', { due_date: '2026-12-12' }))
    expect(marks()).toEqual({ c1: 'working' })
    await act(async () => { resolveRun({ finalText: '', rows: [{ ok: true }] }); await done })
    expect(marks()).toEqual({})
    expect(result.current.state).toBe('idle')
    expect(showToast.undoable).toHaveBeenCalledWith('Changed 1 card', expect.any(Function))
    expect(showToast.success).not.toHaveBeenCalled()
  })

  it('Stop ignores the late reply but still offers Undo for what changed', async () => {
    const { result } = renderHook(() => useAgentRun('b1'))
    let done
    act(() => { done = result.current.run('sort it', 'Working') })
    act(() => patch('c1', { due_date: '2026-12-12' }))
    act(() => result.current.stop())
    expect(result.current.state).toBe('idle')
    expect(marks()).toEqual({})
    expect(showToast.undoable).toHaveBeenCalledTimes(1)
    let out
    await act(async () => { resolveRun({ finalText: 'Alpha moved', rows: [] }); out = await done })
    expect(out).toEqual({ stopped: true })
    expect(result.current.answer).toBeNull()
    expect(result.current.state).toBe('idle')
    expect(marks()).toEqual({})
    expect(showToast.undoable).toHaveBeenCalledTimes(1)
    expect(showToast.success).not.toHaveBeenCalled()
    expect(showToast.error).not.toHaveBeenCalled()
  })

  it('Undo restores the due date and deletes a card the run created', async () => {
    const { result } = renderHook(() => useAgentRun('b1'))
    let done
    act(() => { done = result.current.run('plan', 'Working') })
    act(() => {
      patch('c1', { due_date: '2026-12-12' })
      useBoardStore.setState((s) => ({ cards: { ...s.cards, c9: card('c9', 'New one') } }))
    })
    expect(marks()).toEqual({ c1: 'working', c9: 'working' })
    await act(async () => { resolveRun({ finalText: '', rows: [] }); await done })
    const [message, undo] = showToast.undoable.mock.calls[0]
    expect(message).toBe('Changed 2 cards')
    await act(async () => { undo() })
    expect(updateCard).toHaveBeenCalledWith('c1', { due_date: '2026-12-20' })
    expect(deleteCard).toHaveBeenCalledWith('c9', { silent: true })
    expect(useBoardStore.getState().cards.c1.due_date).toBe('2026-12-20')
  })

  it('says Done when nothing changed and there is no reply', async () => {
    const { result } = renderHook(() => useAgentRun('b1'))
    await act(async () => {
      const done = result.current.run('noop', 'Working')
      resolveRun({ finalText: '', rows: [] })
      await done
    })
    expect(showToast.success).toHaveBeenCalledWith('Done')
    expect(showToast.undoable).not.toHaveBeenCalled()
  })
})

const bar = () => screen.getByRole('textbox')
const type = (text) => fireEvent.change(bar(), { target: { value: text } })
const enter = () => fireEvent.keyDown(bar(), { key: 'Enter' })

describe('BoardComposer runs', () => {
  it('shows Klay, the label and Stop while working; Stop returns to idle', async () => {
    render(<BoardComposer boardId="b1" />)
    type('what is late?')
    await act(async () => { enter() })
    expect(screen.getByRole('img', { name: 'Klay working', hidden: true })).toBeInTheDocument()
    const stop = screen.getByRole('button', { name: 'Stop' })
    await act(async () => { fireEvent.click(stop) })
    expect(screen.queryByRole('button', { name: 'Stop' })).toBeNull()
    expect(bar()).not.toHaveAttribute('readonly')
    await act(async () => { resolveRun({ finalText: 'Alpha is late', rows: [] }) })
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('shows the reply as an answer line, marks the cards it names, and Esc clears both', async () => {
    render(<BoardComposer boardId="b1" />)
    type('what is late?')
    await act(async () => { enter() })
    await act(async () => { resolveRun({ finalText: 'alpha is late.', rows: [] }) })
    expect(screen.getByRole('status')).toHaveTextContent('alpha is late.')
    expect(screen.getByText('Type to ask a follow-up · Esc to clear')).toBeInTheDocument()
    expect(marks()).toEqual({ c1: 'answer' })
    expect(showToast.info).not.toHaveBeenCalled()
    fireEvent.keyDown(bar(), { key: 'Escape' })
    expect(screen.queryByRole('status')).toBeNull()
    expect(marks()).toEqual({})
  })

  it('typing a follow-up clears the answer', async () => {
    render(<BoardComposer boardId="b1" />)
    type('what is late?')
    await act(async () => { enter() })
    await act(async () => { resolveRun({ finalText: 'Beta is late', rows: [] }) })
    expect(marks()).toEqual({ c2: 'answer' })
    type('w')
    expect(screen.queryByRole('status')).toBeNull()
    expect(marks()).toEqual({})
  })

  it('Ask first needs a second Enter (or Run)', async () => {
    useSettingsStore.setState({ composerMode: 'ask' })
    render(<BoardComposer boardId="b1" />)
    type('what is late?')
    await act(async () => { enter() })
    expect(runPillLoop).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Run' })).toBeInTheDocument()
    await act(async () => { enter() })
    expect(runPillLoop).toHaveBeenCalledTimes(1)

    await act(async () => { resolveRun({ finalText: '', rows: [] }) })
    type('and Beta?')
    await act(async () => { enter() })
    expect(runPillLoop).toHaveBeenCalledTimes(1)
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Run' })) })
    expect(runPillLoop).toHaveBeenCalledTimes(2)
  })

  it('scope Selected cards names the selected cards in the prompt', async () => {
    useSettingsStore.setState({ composerScope: 'selected' })
    useCardSelection.setState({ boardId: 'b1', ids: ['c2'] })
    render(<BoardComposer boardId="b1" />)
    expect(screen.getByRole('button', { name: 'Scope: Selected cards' })).toBeInTheDocument()
    type('can you push these a week?')
    await act(async () => { enter() })
    expect(runPillLoop.mock.calls[0][0].text).toBe(
      'can you push these a week? About these cards: "Beta". Only change the selected cards: "Beta".',
    )
  })

  it('scope Selected cards falls back to This board with nothing picked', () => {
    useSettingsStore.setState({ composerScope: 'selected' })
    render(<BoardComposer boardId="b1" />)
    expect(screen.getByRole('button', { name: 'Scope: This board' })).toBeInTheDocument()
  })

  it('quick add offers Undo that deletes what it added', async () => {
    const addCard = vi.fn().mockResolvedValueOnce('n1').mockResolvedValueOnce('n2')
    useBoardStore.setState({ addCard })
    render(<BoardComposer boardId="b1" />)
    type('milk, eggs')
    await act(async () => { enter() })
    const [message, undo] = showToast.undoable.mock.calls[0]
    expect(message).toBe('Added 2 cards to To do')
    undo()
    expect(deleteCard).toHaveBeenCalledWith('n1', { silent: true })
    expect(deleteCard).toHaveBeenCalledWith('n2', { silent: true })
  })
})
