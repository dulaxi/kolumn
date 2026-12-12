import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, renderHook, act } from '@testing-library/react'

import Card from '../components/board/Card'
import CardContextMenu from '../components/board/composer/CardContextMenu'
import { useBoardStore } from '../store/boardStore'
import { useCardSelection, useSelectedCardIds, useCardContextMenu } from '../store/cardSelection'

const card = (id, extra = {}) => ({
  id, board_id: 'b1', column_id: 'col1', position: 0, title: `Title ${id}`,
  description: '', priority: 'low', labels: [], checklist: [], assignees: [], ...extra,
})

const resetSelection = () => useCardSelection.setState({ boardId: null, ids: [] })

beforeEach(() => {
  resetSelection()
  useCardContextMenu.setState({ menu: null })
  useBoardStore.setState({ cards: { c1: card('c1'), c2: card('c2') } })
})
afterEach(() => cleanup())

describe('useCardSelection', () => {
  it('toggles ids on a board and resets when the board changes', () => {
    const s = () => useCardSelection.getState()
    s().toggle('b1', 'c1'); s().toggle('b1', 'c2'); s().toggle('b1', 'c1')
    expect(s().ids).toEqual(['c2'])
    s().toggle('b2', 'c9')
    expect(s()).toMatchObject({ boardId: 'b2', ids: ['c9'] })
  })

  it('add is idempotent; prune drops ids not in the set; clear empties', () => {
    const s = () => useCardSelection.getState()
    s().add('b1', 'c1'); s().add('b1', 'c1'); s().add('b1', 'c2')
    expect(s().ids).toEqual(['c1', 'c2'])
    s().prune(new Set(['c2']))
    expect(s().ids).toEqual(['c2'])
    s().clear()
    expect(s()).toMatchObject({ boardId: null, ids: [] })
  })
})

describe('useSelectedCardIds', () => {
  it('drops ids whose cards are gone from the board store', () => {
    useCardSelection.getState().toggle('b1', 'c1')
    useCardSelection.getState().toggle('b1', 'c2')
    const { result } = renderHook(() => useSelectedCardIds('b1'))
    expect(result.current).toEqual(['c1', 'c2'])
    act(() => useBoardStore.setState({ cards: { c1: card('c1') } }))
    expect(result.current).toEqual(['c1'])
  })

  it('is empty for another board', () => {
    useCardSelection.getState().toggle('b1', 'c1')
    const { result } = renderHook(() => useSelectedCardIds('b2'))
    expect(result.current).toEqual([])
  })
})

describe('Card selection clicks', () => {
  const open = () => screen.getByRole('button', { name: /Task: Title c1/ })
  const root = () => open().parentElement

  it('a plain click opens the card', () => {
    const onClick = vi.fn()
    render(<Card card={card('c1')} onClick={onClick} selectable />)
    fireEvent.click(open())
    expect(onClick).toHaveBeenCalledWith('c1')
    expect(useCardSelection.getState().ids).toEqual([])
  })

  it.each([['metaKey'], ['ctrlKey'], ['shiftKey']])('%s-click selects instead of opening', (mod) => {
    const onClick = vi.fn()
    render(<Card card={card('c1')} onClick={onClick} selectable />)
    fireEvent.click(open(), { [mod]: true })
    expect(onClick).not.toHaveBeenCalled()
    expect(useCardSelection.getState().ids).toEqual(['c1'])
    expect(root().className).toContain('bg-[var(--color-mauve-cream)]')
  })

  it('a second modifier click deselects', () => {
    render(<Card card={card('c1')} onClick={vi.fn()} selectable />)
    fireEvent.click(open(), { metaKey: true })
    fireEvent.click(open(), { metaKey: true })
    expect(useCardSelection.getState().ids).toEqual([])
    expect(root().className).not.toContain('bg-[var(--color-mauve-cream)]')
  })
})

describe('Card outside the board (chat)', () => {
  const open = () => screen.getByRole('button', { name: /Task: Title c1/ })

  it.each([['metaKey'], ['ctrlKey'], ['shiftKey']])('%s-click just opens the card', (mod) => {
    const onClick = vi.fn()
    render(<Card card={card('c1')} onClick={onClick} />)
    fireEvent.click(open(), { [mod]: true })
    expect(onClick).toHaveBeenCalledWith('c1')
    expect(useCardSelection.getState().ids).toEqual([])
  })

  it('right-click is the browser’s own menu', () => {
    render(<Card card={card('c1')} onClick={vi.fn()} />)
    const notPrevented = fireEvent.contextMenu(open().parentElement)
    expect(notPrevented).toBe(true)
    expect(useCardContextMenu.getState().menu).toBeNull()
  })

  it('a ghost card is never picked, even on the board', () => {
    const ghost = { moverName: 'Sam', moverColor: null, moverIcon: null, when: null }
    render(<Card card={card('c1')} onClick={vi.fn()} ghost={ghost} selectable />)
    const root = screen.getAllByRole('button')[0].closest('[class*="rounded"]')
    expect(fireEvent.contextMenu(root)).toBe(true)
    expect(useCardContextMenu.getState().menu).toBeNull()
  })

  it('a picked card does not show as picked outside the board', () => {
    useCardSelection.getState().toggle('b1', 'c1')
    render(<Card card={card('c1')} onClick={vi.fn()} />)
    expect(open().parentElement.className).not.toContain('bg-[var(--color-mauve-cream)]')
  })
})

describe('CardContextMenu', () => {
  it('right-click shows the menu; Rename + Enter updates the title', () => {
    const updateCard = vi.fn()
    useBoardStore.setState({ updateCard })
    render(<><Card card={card('c1')} onClick={vi.fn()} selectable /><CardContextMenu boardId="b1" onOpenCard={vi.fn()} /></>)

    fireEvent.contextMenu(screen.getByRole('button', { name: /Task: Title c1/ }).parentElement, { clientX: 40, clientY: 50 })
    expect(screen.getByRole('menuitem', { name: /Add to selection/ })).toBeTruthy()
    expect(screen.getByRole('menuitem', { name: /Open card/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('menuitem', { name: /Rename/ }))

    const input = screen.getByRole('textbox', { name: 'Card title' })
    expect(input.value).toBe('Title c1')
    fireEvent.change(input, { target: { value: '  New name  ' } })
    fireEvent.submit(input.closest('form'))
    expect(updateCard).toHaveBeenCalledWith('c1', { title: 'New name' })
  })

  it('Open card calls onOpenCard; Add to selection selects and then reads Remove', () => {
    const onOpenCard = vi.fn()
    render(<CardContextMenu boardId="b1" onOpenCard={onOpenCard} />)
    act(() => useCardContextMenu.getState().openAt('c1', 10, 10))
    fireEvent.click(screen.getByRole('menuitem', { name: /Add to selection/ }))
    expect(useCardSelection.getState().ids).toEqual(['c1'])

    act(() => useCardContextMenu.getState().openAt('c1', 10, 10))
    expect(screen.getByRole('menuitem', { name: /Remove from selection/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('menuitem', { name: /Open card/ }))
    expect(onOpenCard).toHaveBeenCalledWith('c1')
  })

  it('unchanged title just closes without updating', () => {
    const updateCard = vi.fn()
    useBoardStore.setState({ updateCard })
    render(<CardContextMenu boardId="b1" onOpenCard={vi.fn()} />)
    act(() => useCardContextMenu.getState().openAt('c1', 10, 10))
    fireEvent.click(screen.getByRole('menuitem', { name: /Rename/ }))
    fireEvent.submit(screen.getByRole('textbox', { name: 'Card title' }).closest('form'))
    expect(updateCard).not.toHaveBeenCalled()
  })
})
