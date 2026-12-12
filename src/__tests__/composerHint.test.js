import { describe, it, expect } from 'vitest'
import { smartHint } from '../lib/composerHint'

const now = new Date(2026, 11, 11) // Fri Dec 11 2026
const columns = [
  { id: 'c1', title: 'To do' },
  { id: 'c2', title: 'In progress' },
  { id: 'c3', title: 'Done' },
]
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

describe('smartHint', () => {
  it('words overdue singular and plural', () => {
    expect(smartHint([card('e', { due_date: '2026-12-09' })], columns, now)).toEqual({ text: '1 card is overdue', cmd: '/triage' })
    expect(smartHint(cards, columns, now)).toEqual({ text: '1 card is overdue', cmd: '/triage' })
    const two = [card('x', { due_date: '2026-12-01' }), card('y', { due_date: '2026-12-02' })]
    expect(smartHint(two, columns, now).text).toBe('2 cards are overdue')
  })
  it('falls back to due this week, then nothing', () => {
    const wk = [card('a', { due_date: '2026-12-11' }), card('b', { due_date: '2026-12-13' }), card('d', { due_date: '2026-12-14' })]
    expect(smartHint(wk, columns, now)).toEqual({ text: '2 cards due this week', cmd: '/week' })
    expect(smartHint([wk[0]], columns, now).text).toBe('1 card due this week')
    expect(smartHint([card('q')], columns, now)).toEqual({ text: '', cmd: null })
  })
})

describe('smartHint with timestamptz due dates', () => {
  const tz = (d) => `${d}T00:00:00+00:00`
  it('counts the last day of the week and overdue', () => {
    const wk = [card('a', { due_date: tz('2026-12-11') }), card('b', { due_date: tz('2026-12-13') }), card('d', { due_date: tz('2026-12-14') })]
    expect(smartHint(wk, columns, now)).toEqual({ text: '2 cards due this week', cmd: '/week' })
    expect(smartHint([card('e', { due_date: tz('2026-12-09') })], columns, now).text).toBe('1 card is overdue')
  })
})
