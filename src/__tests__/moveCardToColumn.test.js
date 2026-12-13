import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../lib/supabase', () => ({ supabase: { from: vi.fn(), channel: vi.fn(), removeChannel: vi.fn() } }))

import { useBoardStore } from '../store/boardStore'
import { moveCardToColumn } from '../components/board/composer/moveCardToColumn'

const card = (id, column_id, position, extra = {}) => ({ id, board_id: 'b1', column_id, position, title: id, completed: false, ...extra })

describe('moveCardToColumn (card menu "Move to", audit A2)', () => {
  let persist, log
  beforeEach(() => {
    persist = vi.fn()
    log = vi.fn()
    useBoardStore.setState({
      columns: { todo: { id: 'todo', board_id: 'b1', title: 'To do', position: 0 }, done: { id: 'done', board_id: 'b1', title: 'Done', position: 1 } },
      cards: {
        a: card('a', 'todo', 0), b: card('b', 'todo', 1), c: card('c', 'todo', 2),
        x: card('x', 'done', 0), y: card('y', 'done', 1), z: card('z', 'done', 2, { archived: true }),
      },
      persistCardPositions: persist,
      logCardMove: log,
    })
  })

  it('puts the card at the end of the target column and closes the gap it left', () => {
    expect(moveCardToColumn('b1', 'a', 'done')).toBe(true)
    const { cards } = useBoardStore.getState()
    expect(cards.a).toMatchObject({ column_id: 'done', position: 2 })
    expect(cards.b.position).toBe(0)
    expect(cards.c.position).toBe(1)
  })

  it('logs and persists like a drag', () => {
    moveCardToColumn('b1', 'b', 'done')
    expect(log).toHaveBeenCalledWith('b', 'todo', 'done', 1, 2)
    expect(persist).toHaveBeenCalledWith(expect.arrayContaining(['a', 'b', 'c', 'x', 'y']), { movedCrossColumn: true, movedCardId: 'b' })
  })

  it('does nothing for the column the card is already in, or a missing column', () => {
    expect(moveCardToColumn('b1', 'a', 'todo')).toBe(false)
    expect(moveCardToColumn('b1', 'a', 'nope')).toBe(false)
    expect(log).not.toHaveBeenCalled()
    expect(persist).not.toHaveBeenCalled()
  })
})
