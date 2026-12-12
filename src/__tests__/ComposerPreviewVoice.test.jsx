import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react'

vi.mock('../lib/pillAgentLoop', () => ({ runPillLoop: vi.fn() }))
vi.mock('../utils/toast', () => ({
  showToast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), undoable: vi.fn() },
}))

import BoardComposer from '../components/board/composer/BoardComposer'
import { makePreviewMatcher } from '../lib/composerPreview'
import { showToast } from '../utils/toast'
import { useBoardStore } from '../store/boardStore'
import { useAuthStore } from '../store/authStore'
import { useCardSelection } from '../store/cardSelection'
import { useComposerMarks } from '../store/composerMarks'

const bar = () => screen.getByRole('textbox', { name: 'Board composer' })
const type = (text) => fireEvent.change(bar(), { target: { value: text } })
const settle = (ms = 200) => act(() => { vi.advanceTimersByTime(ms) })

const card = (id, o = {}) => ({ id, board_id: 'b1', column_id: 'todo', position: 0, title: id, ...o })

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 11, 10, 0)) // Fri
  useAuthStore.setState({ markOnboardingStep: vi.fn() })
  useCardSelection.setState({ boardId: null, ids: [] })
  useComposerMarks.setState({ marks: {} })
  Object.values(showToast).forEach((f) => f.mockReset())
  useBoardStore.setState({
    boards: { b1: { id: 'b1', name: 'Launch' } },
    columns: {
      todo: { id: 'todo', board_id: 'b1', title: 'To do', position: 0 },
      done: { id: 'done', board_id: 'b1', title: 'Done', position: 1 },
    },
    cards: {
      a: card('a', { due_date: '2026-12-11' }),
      b: card('b', { due_date: '2026-12-12' }),
      c: card('c', { due_date: '2026-12-13' }),
      d: card('d', { due_date: '2026-12-20' }),
    },
    labels: {},
    cardLabels: {},
  })
})
afterEach(() => {
  cleanup()
  delete window.SpeechRecognition
  delete window.webkitSpeechRecognition
  vi.useRealTimers()
})

describe('live preview', () => {
  it('marks the cards a typed ask would touch and counts them; clearing removes both', () => {
    render(<BoardComposer boardId="b1" />)
    type('move everything due this week')
    expect(screen.queryByText('3 cards')).toBeNull() // debounced
    settle()
    expect(useComposerMarks.getState().marks).toEqual({ a: 'preview', b: 'preview', c: 'preview' })
    expect(screen.getByText('3 cards')).toBeInTheDocument()
    type('')
    settle()
    expect(useComposerMarks.getState().marks).toEqual({})
    expect(screen.queryByText('3 cards')).toBeNull()
  })

  it('says "1 card" for one, and unmounting clears the marks', () => {
    const { unmount } = render(<BoardComposer boardId="b1" />)
    type('what is due today')
    settle()
    expect(screen.getByText('1 card')).toBeInTheDocument()
    unmount()
    expect(useComposerMarks.getState().marks).toEqual({})
  })

  it('the badge follows the marks: disarming clears both', () => {
    render(<BoardComposer boardId="b1" />)
    type('what is due today')
    settle()
    act(() => useComposerMarks.getState().clearMarks('preview'))
    expect(screen.queryByText('1 card')).toBeNull()
  })

  it('typing on keeps the rings up: they never go empty between keystrokes', () => {
    render(<BoardComposer boardId="b1" />)
    type('move everything due this week')
    settle()
    const rings = { a: 'preview', b: 'preview', c: 'preview' }
    expect(useComposerMarks.getState().marks).toEqual(rings)
    type('move everything due this week ')
    expect(useComposerMarks.getState().marks).toEqual(rings)
    settle(100)
    expect(useComposerMarks.getState().marks).toEqual(rings)
    settle()
    expect(useComposerMarks.getState().marks).toEqual(rings)
  })

  it('does not preview a card add', () => {
    render(<BoardComposer boardId="b1" />)
    type('Buy milk')
    settle()
    expect(useComposerMarks.getState().marks).toEqual({})
  })

  it('the memoised matcher gives back the same array for the same input (500 cards)', () => {
    const cards = Array.from({ length: 500 }, (_, i) => card(`k${i}`, { due_date: '2026-12-12' }))
    const ctx = { columns: [{ id: 'todo', title: 'To do' }], labelsByCard: new Map(), now: new Date(2026, 11, 11) }
    const m = makePreviewMatcher()
    const first = m('due this week', cards, ctx)
    expect(first).toHaveLength(500)
    expect(m('due this week', cards, ctx)).toBe(first)
  })
})

describe('smart hint', () => {
  it('shows the overdue hint on an empty, unfocused bar and its command goes into the bar', () => {
    useBoardStore.setState({ cards: { o: card('o', { due_date: '2026-12-01' }) } })
    render(<BoardComposer boardId="b1" />)
    expect(screen.getByText(/1 card is overdue/)).toBeInTheDocument()
    expect(bar()).toHaveAttribute('placeholder', '')
    expect(bar()).toHaveAttribute('aria-describedby', screen.getByText(/1 card is overdue/).id)
    fireEvent.click(screen.getByRole('button', { name: '/triage' }))
    expect(bar().value.startsWith('/triage')).toBe(true)
    expect(screen.queryByText(/1 card is overdue/)).toBeNull()
  })

  it('falls back to the plain placeholder when nothing is due', () => {
    useBoardStore.setState({ cards: { z: card('z') } })
    render(<BoardComposer boardId="b1" />)
    expect(bar()).toHaveAttribute('placeholder', 'Add a card, or ask Kolumn')
  })

  it('yields to a selection', () => {
    useBoardStore.setState({ cards: { o: card('o', { due_date: '2026-12-01' }) } })
    useCardSelection.setState({ boardId: 'b1', ids: ['o'] })
    render(<BoardComposer boardId="b1" />)
    expect(screen.queryByText(/is overdue/)).toBeNull()
  })
})

describe('voice', () => {
  class FakeRecognition {
    static last = null
    constructor() { FakeRecognition.last = this }
    start() {}
    stop() {}
    abort() {}
    say(parts) {
      this.onresult({ results: parts.map(([t, f]) => Object.assign([{ transcript: t }], { isFinal: f })) })
    }
  }

  it('is hidden without the speech API', () => {
    render(<BoardComposer boardId="b1" />)
    expect(screen.queryByRole('button', { name: 'Voice input' })).toBeNull()
  })

  it('check puts the transcript in the bar after the typed text; X discards', () => {
    window.SpeechRecognition = FakeRecognition
    render(<BoardComposer boardId="b1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Voice input' }))
    act(() => FakeRecognition.last.say([['give it to sam', true], [' and then', false]]))
    expect(screen.getByText('give it to sam')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Use transcript' }))
    expect(bar().value).toBe('give it to sam and then')

    fireEvent.click(screen.getByRole('button', { name: 'Voice input' }))
    act(() => FakeRecognition.last.say([['again', true]]))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel voice input' }))
    expect(bar().value).toBe('give it to sam and then')
  })

  it('keeps the transcript for review when the session ends on its own', () => {
    window.SpeechRecognition = FakeRecognition
    render(<BoardComposer boardId="b1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Voice input' }))
    act(() => FakeRecognition.last.say([['call sam tomorrow', true]]))
    act(() => FakeRecognition.last.onend())
    expect(screen.getByText('call sam tomorrow')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Voice input' })).not.toBeDisabled() // can restart
    fireEvent.click(screen.getByRole('button', { name: 'Use transcript' }))
    expect(bar().value).toBe('call sam tomorrow')
  })

  it('a session that ends having heard nothing just closes', () => {
    window.SpeechRecognition = FakeRecognition
    render(<BoardComposer boardId="b1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Voice input' }))
    act(() => FakeRecognition.last.onerror({ error: 'no-speech' }))
    expect(screen.queryByRole('button', { name: 'Use transcript' })).toBeNull()
    expect(showToast.error).not.toHaveBeenCalled()
  })

  it('network and microphone errors toast; so does a start that throws', () => {
    window.SpeechRecognition = FakeRecognition
    render(<BoardComposer boardId="b1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Voice input' }))
    act(() => FakeRecognition.last.onerror({ error: 'network' }))
    expect(showToast.error).toHaveBeenLastCalledWith('Voice input needs an internet connection')
    fireEvent.click(screen.getByRole('button', { name: 'Voice input' }))
    act(() => FakeRecognition.last.onerror({ error: 'audio-capture' }))
    expect(showToast.error).toHaveBeenLastCalledWith('No microphone was found')
    FakeRecognition.prototype.start = () => { throw new Error('busy') }
    fireEvent.click(screen.getByRole('button', { name: 'Voice input' }))
    expect(showToast.error).toHaveBeenLastCalledWith('Voice input could not start')
    FakeRecognition.prototype.start = () => {}
  })

  it('a blocked microphone says so', () => {
    window.webkitSpeechRecognition = FakeRecognition
    render(<BoardComposer boardId="b1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Voice input' }))
    act(() => FakeRecognition.last.onerror({ error: 'not-allowed' }))
    expect(showToast.error).toHaveBeenCalledWith('Microphone access was blocked')
  })
})
