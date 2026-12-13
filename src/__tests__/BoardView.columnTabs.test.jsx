import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'

// Phone board: no column heading, the selected tab opens the column menu
// (owner pick B, 2026-12-13). The Column stub registers its actions the way
// the real one does and records which ran.
const calls = []
vi.mock('../components/board/Column', async () => {
  const { useRegisterColumnActions } = await import('../components/board/columnActions')
  return {
    default: function ColumnStub({ column }) {
      useRegisterColumnActions(column.id, {
        add: () => calls.push(['add', column.id]),
        rename: () => calls.push(['rename', column.id]),
        wip: () => calls.push(['wip', column.id]),
        remove: () => calls.push(['remove', column.id]),
      })
      return <div />
    },
  }
})
vi.mock('../components/board/composer/BoardComposer', () => ({ default: () => null }))
vi.mock('../components/board/composer/SelectionMenu', () => ({ default: () => null }))
vi.mock('../components/board/composer/CardContextMenu', () => ({ default: () => null }))
vi.mock('../components/klay/PixelKlay', () => ({ default: () => null }))
vi.mock('../hooks/useBoardDnd', () => ({
  useBoardDnd: () => ({ dndContextProps: {}, activeCardId: null, activeCard: null, isMobile: true }),
}))

import BoardView from '../components/board/BoardView'
import { useBoardStore } from '../store/boardStore'

beforeEach(() => {
  calls.length = 0
  // jsdom has no element scrolling; the tab row scrolls its tab into view.
  Element.prototype.scrollTo ??= () => {}
  useBoardStore.setState({
    boards: { b1: { id: 'b1', name: 'One' } },
    columns: {
      todo: { id: 'todo', board_id: 'b1', title: 'To do', position: 0, wip_limit: 1 },
      doing: { id: 'doing', board_id: 'b1', title: 'Doing', position: 1 },
    },
    cards: {
      c1: { id: 'c1', column_id: 'todo', position: 0 },
      c2: { id: 'c2', column_id: 'todo', position: 1 },
    },
  })
})

describe('BoardView phone column tabs', () => {
  it('marks only the selected tab as opening a menu', () => {
    render(<BoardView boardId="b1" />)
    const [todo, doing] = screen.getAllByRole('tab')
    expect(todo).toHaveAttribute('aria-haspopup', 'menu')
    expect(todo).toHaveAttribute('aria-expanded', 'false')
    expect(doing).not.toHaveAttribute('aria-haspopup')
  })

  it('shows the count against the WIP limit', () => {
    render(<BoardView boardId="b1" />)
    expect(screen.getAllByRole('tab')[0]).toHaveTextContent('To do 2/1')
  })

  it('opens the column menu from the selected tab, with Add task first', () => {
    render(<BoardView boardId="b1" />)
    fireEvent.click(screen.getAllByRole('tab')[0])
    const rows = screen.getAllByRole('menuitem').map((r) => r.textContent)
    expect(rows).toEqual(['Add task', 'Rename', 'WIP limit (1)', 'Delete'])
  })

  it("runs the row's action in that column and closes the menu", () => {
    render(<BoardView boardId="b1" />)
    fireEvent.click(screen.getAllByRole('tab')[0])
    fireEvent.click(screen.getByRole('menuitem', { name: 'Rename' }))
    expect(calls).toEqual([['rename', 'todo']])
    expect(screen.getAllByRole('tab')[0]).toHaveAttribute('aria-expanded', 'false')
  })

  it('does not open a menu from a tab that is not selected', () => {
    render(<BoardView boardId="b1" />)
    fireEvent.click(screen.getAllByRole('tab')[1])
    expect(screen.queryByRole('menu')).toBeNull()
  })
})
