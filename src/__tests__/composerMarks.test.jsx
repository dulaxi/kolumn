import { describe, test, expect, beforeEach, vi } from 'vitest'
import { render, act, cleanup } from '@testing-library/react'
import { useBoardStore } from '../store/boardStore'
import { useComposerMarks, useCardMark } from '../store/composerMarks'
import { useCardSelection } from '../store/cardSelection'

vi.mock('../store/authStore', () => ({
  useAuthStore: vi.fn((sel) => sel({ profile: { display_name: 'Alice', icon: null, color: 'bg-blue-200' } })),
}))
vi.mock('../store/settingsStore', () => ({
  useSettingsStore: vi.fn((sel) =>
    sel({ font: 'default', labelStyle: 'default', toggleLabelStyle: vi.fn(), iconStyle: 'plain', toggleIconStyle: vi.fn(), ghostBoards: {} }),
  ),
}))
vi.mock('../components/board/DynamicIcon', () => ({ default: ({ name }) => <span>{name}</span> }))

const { default: Card } = await import('../components/board/Card')
const { default: ComposerHighlight } = await import('../components/board/composer/ComposerHighlight')

const card = {
  id: 'c1', board_id: 'b1', title: 'Fix login', task_number: 3,
  priority: 'medium', completed: false, icon: null, checklist: [], assignee_name: '',
}

beforeEach(() => {
  useComposerMarks.setState({ marks: {} })
  useCardSelection.setState({ boardId: null, ids: [] })
  useBoardStore.setState({ cards: {}, labels: {}, cardLabels: {}, _tempIdMap: {} })
})

describe('composer marks store', () => {
  test('setMarks marks every id; clearMarks(kind) drops only that kind; clearMarks() drops all', () => {
    const { setMarks, clearMarks } = useComposerMarks.getState()
    setMarks(['a', 'b'], 'preview')
    setMarks(['c'], 'working')
    expect(useComposerMarks.getState().marks).toEqual({ a: 'preview', b: 'preview', c: 'working' })
    clearMarks('preview')
    expect(useComposerMarks.getState().marks).toEqual({ c: 'working' })
    clearMarks()
    expect(useComposerMarks.getState().marks).toEqual({})
  })

  test('useCardMark re-renders only the card whose mark changed', () => {
    const renders = { a: 0, b: 0 }
    const Probe = ({ id }) => { useCardMark(id); renders[id]++; return null }
    render(<><Probe id="a" /><Probe id="b" /></>)
    act(() => useComposerMarks.getState().setMarks(['a'], 'answer'))
    expect(renders).toEqual({ a: 2, b: 1 })
  })
})

describe('Card marks', () => {
  const mark = (m, props = {}) => {
    useComposerMarks.getState().setMarks(['c1'], m)
    return render(<Card card={card} onClick={vi.fn()} {...props} />).container.firstChild
  }

  test('a preview mark renders a dashed blue outline', () => {
    const c = mark('preview').className
    expect(c).toContain('outline-dashed')
    expect(c).toContain('outline-[var(--border-mark)]')
  })

  test('working dims the ring; answer does not; no mark renders none', () => {
    expect(mark('working').className).toContain('opacity-75')
    cleanup()
    expect(mark('answer').className).toContain('outline-2')
    expect(mark('answer').className).not.toContain('opacity-75')
    cleanup()
    useComposerMarks.setState({ marks: {} })
    expect(render(<Card card={card} onClick={vi.fn()} />).container.firstChild.className).not.toContain('--border-mark')
  })

  test('every mark is a 2px ring inset 2px, like the card focus ring (owner, 2026-12-12)', () => {
    for (const m of ['preview', 'working', 'answer']) {
      const c = mark(m).className
      expect(c).toContain('outline-2')
      expect(c).toContain('-outline-offset-2')
      expect(c).not.toMatch(/1\.5px|-outline-offset-1\b/)
      cleanup()
    }
  })

  test('preview + selected keeps the mauve fill and the dashed mark', () => {
    const c = mark('preview', { isSelected: true }).className
    expect(c).toContain('bg-[var(--color-mauve-cream)]')
    expect(c).toContain('outline-dashed')
  })

  test('answer + selected keeps the mauve fill and the ring', () => {
    const c = mark('answer', { isSelected: true }).className
    expect(c).toContain('bg-[var(--color-mauve-cream)]')
    expect(c).toContain('outline-[var(--border-mark)]')
  })

  test('ghost + mark shows both', () => {
    const c = mark('preview', { ghost: { moverName: 'Maya', moverColor: 'bg-blue-200', when: 'now' } }).className
    expect(c).toContain('border-dashed')
    expect(c).toContain('outline-[var(--border-mark)]')
  })
})

describe('ComposerHighlight token looks', () => {
  const text = 'Move Try labels to #done /sort'
  const spanFor = (container, kind) => container.querySelector(`[data-token="${kind}"]`)

  test('card token: mauve background, text unchanged', () => {
    const { container } = render(
      <ComposerHighlight text={text} tokens={[{ start: 5, end: 15, kind: 'card' }]} className="x" />,
    )
    expect(spanFor(container, 'card').className).toContain('bg-[var(--color-mauve-cream)]')
    expect(container.firstChild.textContent).toBe(text)
  })

  test('command is blue on label-blue, person uses the secondary fill, label stays plain blue text', () => {
    const { container } = render(
      <ComposerHighlight
        text={text}
        tokens={[
          { start: 5, end: 15, kind: 'person' },
          { start: 19, end: 24, kind: 'label' },
          { start: 25, end: 30, kind: 'command' },
        ]}
        className="x"
      />,
    )
    expect(spanFor(container, 'command').className).toContain('bg-[var(--label-blue-bg)]')
    expect(spanFor(container, 'command').className).toContain('text-[var(--text-accent)]')
    expect(spanFor(container, 'person').className).toContain('bg-[var(--fill-secondary)]')
    expect(spanFor(container, 'label').className).not.toContain('bg-')
    expect(container.firstChild.textContent).toBe(text)
  })

  test('no token look uses padding or margin', () => {
    const kinds = ['date', 'label', 'command', 'card', 'person', 'section']
    const { container } = render(
      <ComposerHighlight text="abcdef" tokens={kinds.map((kind, i) => ({ start: i, end: i + 1, kind }))} className="x" />,
    )
    for (const k of kinds) expect(spanFor(container, k).className).not.toMatch(/(^|\s)-?[pm][xytblrse]?-/)
  })
})
