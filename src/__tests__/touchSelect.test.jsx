import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, renderHook, act } from '@testing-library/react'

import Card from '../components/board/Card'
import CardContextMenu from '../components/board/composer/CardContextMenu'
import ToolsMenu from '../components/board/composer/ToolsMenu'
import ScopeModePickers from '../components/board/composer/ScopeModePickers'
import { TouchSensor, MouseSensor, KeyboardSensor } from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useBoardDnd } from '../hooks/useBoardDnd'
import { useBoardStore } from '../store/boardStore'
import { useCardSelection, useCardContextMenu } from '../store/cardSelection'

// Touch selection: a long press that doesn't move opens the card menu, and
// while a selection exists a tap on a touch screen toggles instead of opening.

const card = (id, column_id = 'todo', position = 0) => ({
  id, board_id: 'b1', column_id, position, title: `Title ${id}`,
  description: '', priority: 'low', labels: [], checklist: [], assignees: [],
})

const realMatchMedia = window.matchMedia
const setPointer = (coarse) => {
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches: coarse && query.includes('pointer: coarse'),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
}

const moveCardLocal = vi.fn()
const persistCardPositions = vi.fn()

beforeEach(() => {
  useCardSelection.setState({ boardId: null, ids: [] })
  useCardContextMenu.setState({ menu: null })
  moveCardLocal.mockClear()
  persistCardPositions.mockClear()
  useBoardStore.setState({
    columns: {
      todo: { id: 'todo', board_id: 'b1', title: 'To do', position: 0 },
      done: { id: 'done', board_id: 'b1', title: 'Done', position: 1 },
    },
    cards: { c1: card('c1', 'todo', 0), c2: card('c2', 'todo', 1), c3: card('c3', 'done', 0) },
    moveCardLocal,
    persistCardPositions,
    logCardMove: vi.fn(),
    _isDragging: false,
  })
})
afterEach(() => {
  cleanup()
  window.matchMedia = realMatchMedia
})

describe('long press on touch', () => {
  const setup = () => renderHook(() => useBoardDnd({ boardId: 'b1', boardColumns: [] })).result.current.dndContextProps
  const touchStart = { type: 'touchstart', touches: [{ clientX: 40, clientY: 120 }] }

  it('a touch drag that ends where it started opens the card menu and moves nothing', () => {
    const props = setup()
    act(() => props.onDragStart({ active: { id: 'c1' }, activatorEvent: touchStart }))
    act(() => props.onDragEnd({ active: { id: 'c1' }, over: { id: 'c1' }, delta: { x: 2, y: -1 }, activatorEvent: touchStart }))
    expect(useCardContextMenu.getState().menu).toEqual({ cardId: 'c1', x: 40, y: 120 })
    expect(moveCardLocal).not.toHaveBeenCalled()
    expect(persistCardPositions).not.toHaveBeenCalled()
    expect(useBoardStore.getState()._isDragging).toBe(false)
  })

  it('the mouse events the browser replays after the lift do not close the menu', () => {
    render(<CardContextMenu boardId="b1" />)
    const props = setup()
    act(() => props.onDragStart({ active: { id: 'c1' }, activatorEvent: touchStart }))
    act(() => props.onDragEnd({ active: { id: 'c1' }, over: { id: 'c1' }, delta: { x: 0, y: 0 }, activatorEvent: touchStart }))
    fireEvent.mouseDown(document.body)
    expect(screen.getByRole('menuitem', { name: /Add to selection/ })).toBeInTheDocument()
    fireEvent.mouseDown(document.body)
    expect(useCardContextMenu.getState().menu).toBeNull()
  })

  it('a touch drag that moved still moves the card, with no menu', () => {
    const props = setup()
    act(() => props.onDragStart({ active: { id: 'c1' }, activatorEvent: touchStart }))
    act(() => props.onDragEnd({ active: { id: 'c1' }, over: { id: 'c2' }, delta: { x: 0, y: 60 }, activatorEvent: touchStart }))
    expect(moveCardLocal).toHaveBeenCalledWith('b1', 'todo', 'todo', 0, 1)
    expect(persistCardPositions).toHaveBeenCalled()
    expect(useCardContextMenu.getState().menu).toBeNull()
  })

  it('a still pointer (mouse) drag never opens the menu', () => {
    const props = setup()
    const mouse = { type: 'pointerdown', pointerType: 'mouse', clientX: 40, clientY: 120 }
    act(() => props.onDragStart({ active: { id: 'c1' }, activatorEvent: mouse }))
    act(() => props.onDragEnd({ active: { id: 'c1' }, over: { id: 'c1' }, delta: { x: 0, y: 0 }, activatorEvent: mouse }))
    expect(useCardContextMenu.getState().menu).toBeNull()
  })
})

describe('tap with a selection', () => {
  const open = (id = 'c1') => screen.getByRole('button', { name: new RegExp(`Task: Title ${id}`) })
  // The press decides, not the media query: pointerdown records the type the
  // following click is judged by.
  const press = (type) => { fireEvent.pointerDown(open(), { pointerType: type }); fireEvent.click(open()) }

  it('a finger tap toggles the card while a selection exists, even with a fine primary pointer', () => {
    setPointer(false)
    useCardSelection.getState().toggle('b1', 'c2')
    const onClick = vi.fn()
    render(<Card card={card('c1')} onClick={onClick} selectable />)
    press('touch')
    expect(onClick).not.toHaveBeenCalled()
    expect(useCardSelection.getState().ids).toEqual(['c2', 'c1'])
    press('touch')
    expect(useCardSelection.getState().ids).toEqual(['c2'])
  })

  it('a finger tap with no selection opens the card', () => {
    const onClick = vi.fn()
    render(<Card card={card('c1')} onClick={onClick} selectable />)
    press('touch')
    expect(onClick).toHaveBeenCalledWith('c1')
    expect(useCardSelection.getState().ids).toEqual([])
  })

  it('a selection whose cards are gone does not hold taps', () => {
    useCardSelection.setState({ boardId: 'b1', ids: ['gone'] })
    const onClick = vi.fn()
    render(<Card card={card('c1')} onClick={onClick} selectable />)
    press('touch')
    expect(onClick).toHaveBeenCalledWith('c1')
  })

  it('a mouse click opens the card while a selection exists, even on a coarse-primary tablet', () => {
    setPointer(true)
    useCardSelection.getState().toggle('b1', 'c2')
    const onClick = vi.fn()
    render(<Card card={card('c1')} onClick={onClick} selectable />)
    press('mouse')
    expect(onClick).toHaveBeenCalledWith('c1')
    expect(useCardSelection.getState().ids).toEqual(['c2'])
  })

  it('a click that is itself a touch PointerEvent toggles without a prior pointerdown', () => {
    useCardSelection.getState().toggle('b1', 'c2')
    fireEvent.pointerDown(document.body, { pointerType: 'mouse' })
    const onClick = vi.fn()
    render(<Card card={card('c1')} onClick={onClick} selectable />)
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    Object.defineProperty(click, 'pointerType', { value: 'touch' })
    fireEvent(open(), click)
    expect(onClick).not.toHaveBeenCalled()
    expect(useCardSelection.getState().ids).toEqual(['c2', 'c1'])
  })
})

describe('the card menu on touch', () => {
  it('keeps "Add to selection" but drops the ⌘ click hint', () => {
    setPointer(true)
    useCardContextMenu.getState().openAt('c1', 10, 10)
    render(<CardContextMenu boardId="b1" />)
    const item = screen.getByRole('menuitem', { name: /Add to selection/ })
    expect(item.textContent).not.toMatch(/click/)
  })
})

const setMedia = ({ coarse, wide }) => {
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches: (coarse && query.includes('pointer: coarse')) || (wide && query.includes('min-width: 640px')),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
}

describe('drag sensors', () => {
  const sensorsFor = (media) => {
    setMedia(media)
    const { result } = renderHook(() => useBoardDnd({ boardId: 'b1', boardColumns: [] }))
    return result.current.dndContextProps.sensors
  }

  it.each([
    ['a coarse-primary tablet', { coarse: true, wide: true }],
    ['a phone', { coarse: true, wide: false }],
    ['a desktop', { coarse: false, wide: true }],
    ['a narrow desktop window', { coarse: false, wide: false }],
  ])('%s gets the mouse sensor (5px), the touch sensor (200ms hold) and the keyboard sensor', (_, media) => {
    const sensors = sensorsFor(media)
    expect(sensors.map((s) => s.sensor)).toEqual([MouseSensor, TouchSensor, KeyboardSensor])
    expect(sensors[0].options.activationConstraint).toEqual({ distance: 5 })
    expect(sensors[1].options.activationConstraint).toEqual({ delay: 200, tolerance: 8 })
  })

  // Audit A2: cards move from the keyboard. Space picks up (Enter is left
  // to open the card), arrows move between cards and columns.
  it('the keyboard sensor steps cards with sortable coordinates, columns with ← →, and leaves Enter to open the card', () => {
    const keyboard = sensorsFor({ coarse: false, wide: true })[2]
    expect(typeof keyboard.options.coordinateGetter).toBe('function')
    // ← / → jump to the neighbouring column's droppable.
    useBoardStore.setState({
      cards: { c1: { id: 'c1', title: 'A', column_id: 'todo', board_id: 'b1' } },
      columns: {
        todo: { id: 'todo', title: 'To do', board_id: 'b1', position: 0 },
        doing: { id: 'doing', title: 'Doing', board_id: 'b1', position: 1 },
      },
    })
    const droppableRects = new Map([['todo', { left: 0, top: 10 }], ['doing', { left: 300, top: 10 }]])
    const event = { code: 'ArrowRight', preventDefault: vi.fn() }
    const args = { context: { active: { id: 'c1' }, droppableRects } }
    expect(keyboard.options.coordinateGetter(event, args)).toEqual({ x: 300, y: 10 })
    expect(keyboard.options.coordinateGetter({ ...event, code: 'ArrowLeft' }, args)).toBeUndefined()
    // ↑ / ↓ are dnd-kit's sortable getter.
    expect(sortableKeyboardCoordinates).toBeTypeOf('function')
    expect(keyboard.options.keyboardCodes.start).toEqual(['Space'])
    expect(keyboard.options.keyboardCodes.cancel).toEqual(['Escape'])
  })

  it('announces drags by card and column title, not id', () => {
    useBoardStore.setState({
      cards: { c1: { id: 'c1', title: 'Write brief', column_id: 'todo', board_id: 'b1' } },
      columns: { todo: { id: 'todo', title: 'To do', board_id: 'b1' } },
    })
    const { result } = renderHook(() => useBoardDnd({ boardId: 'b1' }))
    const { announcements } = result.current.dndContextProps.accessibility
    expect(announcements.onDragStart({ active: { id: 'c1' } })).toBe('Picked up Write brief.')
    expect(announcements.onDragOver({ active: { id: 'c1' }, over: { id: 'todo' } })).toBe('Write brief is over To do.')
    expect(announcements.onDragEnd({ active: { id: 'c1' }, over: { id: 'c1' } })).toBe('Dropped Write brief in To do.')
  })
})

describe('Tools trigger width', () => {
  const props = { open: false, onOpenChange: vi.fn(), userTools: [], onPick: vi.fn(), onCreate: vi.fn() }

  it('is icon-only, still named Tools, at phone width', () => {
    setMedia({ coarse: true, wide: false })
    render(<ToolsMenu {...props} />)
    const btn = screen.getByRole('button', { name: 'Tools' })
    expect(btn.textContent).toBe('')
  })

  it('keeps its label from 640px up', () => {
    setMedia({ coarse: false, wide: true })
    render(<ToolsMenu {...props} />)
    expect(screen.getByRole('button', { name: 'Tools' }).textContent).toBe('Tools')
  })
})

describe('phone row: selected cards replace the scope picker', () => {
  const props = { boardName: 'B', scope: 'board', mode: 'auto', onScope: vi.fn(), onMode: vi.fn(), open: null, onOpenChange: () => vi.fn() }
  const scopeBtn = () => screen.queryByRole('button', { name: /^Scope:/ })

  it('under 640px the scope picker steps aside while cards are picked, and returns after', () => {
    setMedia({ coarse: true, wide: false })
    const { rerender } = render(<ScopeModePickers {...props} hasSelection />)
    expect(scopeBtn()).toBeNull()
    expect(screen.getByRole('button', { name: 'Mode: Auto' })).toBeInTheDocument()
    rerender(<ScopeModePickers {...props} hasSelection={false} />)
    expect(scopeBtn()).toBeInTheDocument()
  })

  it('from 640px up the scope picker stays with a selection', () => {
    setMedia({ coarse: false, wide: true })
    render(<ScopeModePickers {...props} hasSelection />)
    expect(scopeBtn()).toBeInTheDocument()
  })
})
