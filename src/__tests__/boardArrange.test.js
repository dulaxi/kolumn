import { describe, it, expect } from 'vitest'
import { sectionCards, sortOrder, groupOrder, positionChanges } from '../lib/boardArrange'

const card = (id, extra = {}) => ({ id, column_id: 'todo', position: 0, title: id, ...extra })
const ids = (cards) => cards.map((c) => c.id)

describe('sectionCards', () => {
  it('is one section in board order, without archived cards', () => {
    const cards = {
      a: card('a', { position: 2 }),
      b: card('b', { position: 0 }),
      c: card('c', { position: 1, archived: true }),
      d: card('d', { column_id: 'done' }),
    }
    expect(ids(sectionCards(cards, 'todo'))).toEqual(['b', 'a'])
  })
})

describe('sortOrder', () => {
  it('sorts by due date, soonest first, cards with no date last', () => {
    const cards = [card('none'), card('late', { due_date: '2026-12-30' }), card('soon', { due_date: '2026-12-19' })]
    expect(ids(sortOrder(cards, 'Due date'))).toEqual(['soon', 'late', 'none'])
  })

  it('sorts by priority, high first', () => {
    const cards = [card('low', { priority: 'low' }), card('none', { priority: null }), card('high', { priority: 'high' }), card('med', { priority: 'medium' })]
    expect(ids(sortOrder(cards, 'Priority'))).toEqual(['high', 'med', 'low', 'none'])
  })

  it('sorts by person A to Z, unassigned last', () => {
    const cards = [card('x'), card('sam', { assignee_name: 'Sam' }), card('ada', { assignees: ['ada'] })]
    expect(ids(sortOrder(cards, 'Assignee'))).toEqual(['ada', 'sam', 'x'])
  })

  it('sorts titles A to Z with numbers in number order', () => {
    const cards = [card('c', { title: 'Task 10' }), card('a', { title: 'task 2' }), card('b', { title: 'Apple' })]
    expect(ids(sortOrder(cards, 'Title'))).toEqual(['b', 'a', 'c'])
  })

  it('keeps tied cards in their current order', () => {
    const cards = [card('1', { priority: 'high' }), card('2', { priority: 'low' }), card('3', { priority: 'high' })]
    expect(ids(sortOrder(cards, 'Priority'))).toEqual(['1', '3', '2'])
  })
})

describe('groupOrder', () => {
  const labels = { a: ['Sales'], b: ['Design'], c: ['sales'], d: [], e: ['Zeta', 'Design'] }
  const labelsOf = (c) => labels[c.id] || []

  it('puts cards with the same label together, groups in first-seen order, no label last', () => {
    const cards = ['a', 'd', 'b', 'c', 'e'].map((id) => card(id))
    // e goes with Design (its first label A to Z); "sales" matches "Sales".
    expect(ids(groupOrder(cards, 'Label', labelsOf))).toEqual(['a', 'c', 'b', 'e', 'd'])
  })

  it('groups by person, first-seen order, unassigned last', () => {
    const cards = [card('1', { assignee_name: 'Sam' }), card('2'), card('3', { assignee_name: 'Ada' }), card('4', { assignee_name: 'sam' })]
    expect(ids(groupOrder(cards, 'Assignee'))).toEqual(['1', '4', '3', '2'])
  })

  it('groups by priority in high, medium, low order', () => {
    const cards = [card('l', { priority: 'low' }), card('h', { priority: 'high' }), card('m', { priority: 'medium' }), card('h2', { priority: 'high' })]
    expect(ids(groupOrder(cards, 'Priority'))).toEqual(['h', 'h2', 'm', 'l'])
  })
})

describe('positionChanges', () => {
  it('gives the new order the section’s own positions, only for cards that move', () => {
    const a = card('a', { position: 10 })
    const b = card('b', { position: 20 })
    const c = card('c', { position: 30 })
    expect(positionChanges([a, b, c], [b, a, c])).toEqual({ after: { b: 10, a: 20 }, before: { b: 20, a: 10 } })
  })

  it('renumbers from 0 when two cards share a position', () => {
    const a = card('a', { position: 0 })
    const b = card('b', { position: 0 })
    // b already sits at 0; only a moves.
    expect(positionChanges([a, b], [b, a]).after).toEqual({ a: 1 })
  })

  it('is empty when the order is unchanged', () => {
    const a = card('a', { position: 0 })
    const b = card('b', { position: 1 })
    expect(positionChanges([a, b], [a, b]).after).toEqual({})
  })
})
