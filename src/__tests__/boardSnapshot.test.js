import { describe, it, expect } from 'vitest'
import { takeSnapshot, diffSnapshot, undoPlan } from '../lib/boardSnapshot'

const card = (id, o = {}) => ({
  id, column_id: 'c1', position: 0, title: id, description: '', due_date: null,
  priority: 'medium', assignees: [], assignee_name: null, completed: false, ...o,
})
const cards = [
  card('a', { due_date: '2026-12-11' }),
  card('b', { due_date: '2026-12-12', assignees: ['Sam Lee'], assignee_name: 'Sam Lee' }),
  card('c', { due_date: '2026-12-13', column_id: 'c2' }),
  card('d', { due_date: '2026-12-14' }),
  card('e', { due_date: '2026-12-09' }),
  card('f', { due_date: '2026-12-11', completed: true, column_id: 'c3' }),
  card('g', { column_id: 'other' }),
]
const labelsByCard = new Map([['b', ['Urgent']], ['c', ['urgent']], ['d', ['later']]])

describe('snapshots', () => {
  it('takeSnapshot deep-copies and normalises labels', () => {
    const snap = takeSnapshot(cards, labelsByCard)
    expect(snap.b.labels).toEqual(['urgent'])
    cards[1].assignees.push('X')
    expect(snap.b.assignees).toEqual(['Sam Lee'])
    cards[1].assignees.pop()
  })

  it('diffSnapshot finds changed, created and deleted', () => {
    const before = takeSnapshot([card('a'), card('b'), card('c')])
    const after = [card('a', { title: 'new' }), card('b'), card('z')]
    expect(diffSnapshot(before, after)).toEqual({ changed: ['a'], created: ['z'], deleted: ['c'] })
    const labelled = diffSnapshot(before, [card('a'), card('b'), card('c')], new Map([['b', ['x']]]))
    expect(labelled.changed).toEqual(['b'])
  })

  it('undoPlan restores only fields still holding the run value', () => {
    const before = takeSnapshot([card('a', { column_id: 'c1', due_date: '2026-12-11' })])
    const runCards = [card('a', { column_id: 'c2', due_date: '2026-12-20' }), card('n')]
    const run = takeSnapshot(runCards)
    // user then moved the due date by hand
    const now2 = [card('a', { column_id: 'c2', due_date: '2026-12-25' }), card('n')]
    expect(undoPlan(before, run, now2)).toEqual([
      { id: 'a', op: 'update', fields: { column_id: 'c1' } },
      { id: 'n', op: 'delete' },
    ])
  })

  it('undoPlan skips created cards already gone and deleted ones', () => {
    const before = takeSnapshot([card('a')])
    const run = takeSnapshot([card('n')])
    expect(undoPlan(before, run, [])).toEqual([])
  })
})


describe('due_date shapes', () => {
  it('treats a bare date and its timestamptz echo as the same day', () => {
    const before = takeSnapshot([card('a', { due_date: '2026-12-11' })])
    const echo = [card('a', { due_date: '2026-12-11T00:00:00+00:00' })]
    expect(diffSnapshot(before, echo).changed).toEqual([])
    const run = takeSnapshot([card('a', { due_date: '2026-12-13' })])
    const now = [card('a', { due_date: '2026-12-13T00:00:00+00:00' })]
    expect(undoPlan(before, run, now)).toEqual([{ id: 'a', op: 'update', fields: { due_date: '2026-12-11' } }])
  })
})
