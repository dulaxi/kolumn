import { describe, it, expect } from 'vitest'
import { parseQuickAdd, splitQuickAdd, guessIntent, ASK_VERBS } from '../lib/composerParse'

const now = new Date(2026, 11, 11) // Fri Dec 11 2026

describe('parseQuickAdd', () => {
  it('parses a date word and a label, with token offsets', () => {
    const text = 'Call Sam about the venue tomorrow #urgent'
    const r = parseQuickAdd(text, now)
    expect(r.title).toBe('Call Sam about the venue')
    expect(r.dueDate).toBe('2026-12-12')
    expect(r.labels).toEqual(['urgent'])
    expect(r.tokens.map((t) => t.kind)).toEqual(['date', 'label'])
    expect(text.slice(r.tokens[0].start, r.tokens[0].end)).toBe('tomorrow')
    expect(text.slice(r.tokens[1].start, r.tokens[1].end)).toBe('#urgent')
  })

  it('resolves weekdays strictly after today', () => {
    expect(parseQuickAdd('Ship it fri', now).dueDate).toBe('2026-12-18')
    expect(parseQuickAdd('Ship it Monday', now).dueDate).toBe('2026-12-14')
  })

  it('resolves next week to next Monday', () => {
    expect(parseQuickAdd('Plan offsite next week', now).dueDate).toBe('2026-12-14')
  })

  it('resolves month-day, rolling to next year when past', () => {
    expect(parseQuickAdd('Pay rent Jan 3', now).dueDate).toBe('2027-01-03')
    expect(parseQuickAdd('Party Dec 24', now).dueDate).toBe('2026-12-24')
  })

  it('treats tonight as today', () => {
    expect(parseQuickAdd('Dinner tonight', now).dueDate).toBe('2026-12-11')
  })

  it('does not match a weekday inside a domain', () => {
    const r = parseQuickAdd('Review Monday.com pricing', now)
    expect(r.dueDate).toBeNull()
    expect(r.title).toBe('Review Monday.com pricing')
  })

  it('needs a capital for May', () => {
    expect(parseQuickAdd('Fix the may release', now).dueDate).toBeNull()
    expect(parseQuickAdd('Trip May 5', now).dueDate).toBe('2027-05-05')
  })

  it('ignores # that is not a label', () => {
    const r = parseQuickAdd('Learn C# and issue#4 #', now)
    expect(r.labels).toEqual([])
    expect(r.title).toBe('Learn C# and issue#4 #')
  })

  it('lower-cases and de-dupes labels', () => {
    const r = parseQuickAdd('#Urgent thing #urgent', now)
    expect(r.labels).toEqual(['urgent'])
    expect(r.title).toBe('thing')
  })

  it('takes only the first date', () => {
    const r = parseQuickAdd('today and tomorrow', now)
    expect(r.dueDate).toBe('2026-12-11')
    expect(r.title).toBe('and tomorrow')
  })
})

describe('splitQuickAdd', () => {
  it('splits on newlines and drops empties', () => {
    expect(splitQuickAdd('a\nb\n\n c')).toEqual(['a', 'b', 'c'])
  })
  it('splits a comma list', () => {
    expect(splitQuickAdd('milk, eggs, bread')).toHaveLength(3)
  })
  it('keeps prose with a command start whole', () => {
    expect(splitQuickAdd('Add milk, eggs')).toHaveLength(1)
  })
  it('returns a single trimmed item otherwise', () => {
    expect(splitQuickAdd('one')).toEqual(['one'])
  })
})

describe('guessIntent', () => {
  it('guesses ask for verbs and questions', () => {
    expect(guessIntent('Move done cards to archive')).toBe('ask')
    expect(guessIntent('what is overdue?')).toBe('ask')
    expect(guessIntent('Plan offsite next week')).toBe('ask')
  })
  it('guesses card otherwise', () => {
    expect(guessIntent('Buy milk')).toBe('card')
  })
  it('exports the verb list', () => {
    expect(ASK_VERBS).toContain('move')
  })
})
