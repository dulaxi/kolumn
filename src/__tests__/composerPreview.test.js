import { describe, it, expect } from 'vitest'
import { matchPreview, makePreviewMatcher } from '../lib/composerPreview'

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
const labelsByCard = new Map([['b', ['Urgent']], ['c', ['urgent']], ['d', ['later']]])
const ctx = { columns, labelsByCard, now }

describe('matchPreview', () => {
  it('matches due this week (today through Sunday), not Monday', () => {
    expect(matchPreview('move everything due this week to In progress', cards, ctx)).toEqual(['a', 'b', 'c'])
  })
  it('matches today, tomorrow and overdue', () => {
    expect(matchPreview('Due Today', cards, ctx)).toEqual(['a'])
    expect(matchPreview('due tomorrow', cards, ctx)).toEqual(['b'])
    expect(matchPreview('archive overdue', cards, ctx)).toEqual(['e'])
  })
  it('ANDs phrases', () => {
    expect(matchPreview('tagged urgent assigned to Sam', cards, ctx)).toEqual(['b'])
    expect(matchPreview('#urgent for sam due today', cards, ctx)).toEqual([])
  })
  it('matches a column and includes completed cards only for their column', () => {
    expect(matchPreview('show cards in To do', cards, ctx)).toEqual(['a', 'b', 'd', 'e'])
    expect(matchPreview('what is in done', cards, ctx)).toEqual(['f'])
  })
  it('returns [] with no phrase', () => {
    expect(matchPreview('hello', cards, ctx)).toEqual([])
  })
  it('memoises by reference', () => {
    const m = makePreviewMatcher()
    const one = m('due today', cards, ctx)
    expect(m('due today', cards, ctx)).toBe(one)
    expect(m('due tomorrow', cards, ctx)).not.toBe(one)
  })
  it('defaults now to the current date when the context has none', () => {
    const m = makePreviewMatcher()
    expect(() => m('due today', cards, { columns, labelsByCard })).not.toThrow()
    expect(() => m('due today', cards)).not.toThrow()
  })
  it('a column titled "In …" is also named by its title alone, but not as a destination', () => {
    expect(matchPreview("what's in progress", cards, ctx)).toEqual(['c'])
    expect(matchPreview('anything In progress', cards, ctx)).toEqual(['c'])
    expect(matchPreview('move everything due this week to In progress', cards, ctx)).toEqual(['a', 'b', 'c'])
  })
})


describe('matchPreview with timestamptz due dates', () => {
  const tz = cards.map((c) => (c.due_date ? { ...c, due_date: `${c.due_date}T00:00:00+00:00` } : c))
  it('matches today, tomorrow, overdue and the whole week like bare dates', () => {
    expect(matchPreview('due today', tz, ctx)).toEqual(['a'])
    expect(matchPreview('due tomorrow', tz, ctx)).toEqual(['b'])
    expect(matchPreview('archive overdue', tz, ctx)).toEqual(['e'])
    expect(matchPreview('due this week', tz, ctx)).toEqual(['a', 'b', 'c'])
  })
})
