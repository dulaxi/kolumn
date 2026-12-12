import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, act } from '@testing-library/react'

// Only BoardView's own effects are under test; its children are stubs.
vi.mock('../components/board/Column', () => ({ default: () => null }))
vi.mock('../components/board/composer/BoardComposer', () => ({ default: () => null }))
vi.mock('../components/board/composer/SelectionMenu', () => ({ default: () => null }))
vi.mock('../components/board/composer/CardContextMenu', () => ({ default: () => null }))
vi.mock('../components/klay/PixelKlay', () => ({ default: () => null }))
vi.mock('../hooks/useBoardDnd', () => ({
  useBoardDnd: () => ({ dndContextProps: {}, activeCardId: null, activeCard: null, isMobile: false }),
}))

import BoardView from '../components/board/BoardView'
import { useBoardStore } from '../store/boardStore'
import { useCardSelection, useCardContextMenu } from '../store/cardSelection'

beforeEach(() => {
  useBoardStore.setState({
    boards: { b1: { id: 'b1', name: 'One' }, b2: { id: 'b2', name: 'Two' } },
    columns: {},
    cards: {},
  })
  useCardSelection.setState({ boardId: null, ids: [] })
  useCardContextMenu.setState({ menu: null })
})

describe('BoardView leaving a board', () => {
  it('closes an open card menu and drops the selection when the board changes', () => {
    const { rerender } = render(<BoardView boardId="b1" />)
    act(() => {
      useCardSelection.getState().toggle('b1', 'c1')
      useCardContextMenu.getState().openAt('c1', 10, 10)
    })
    rerender(<BoardView boardId="b2" />)
    expect(useCardContextMenu.getState().menu).toBeNull()
    expect(useCardSelection.getState().ids).toEqual([])
  })

  it('closes an open card menu on unmount', () => {
    const { unmount } = render(<BoardView boardId="b1" />)
    act(() => useCardContextMenu.getState().openAt('c1', 10, 10))
    unmount()
    expect(useCardContextMenu.getState().menu).toBeNull()
  })
})
