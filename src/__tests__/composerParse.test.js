import { describe, it, expect } from 'vitest'
import { parseQuickAdd, splitQuickAdd, splitQuickAddRanges, planCards, guessIntent, ASK_VERBS } from '../lib/composerParse'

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

describe('parseQuickAdd edge cases', () => {
  const overlaps = (tokens) => tokens.some((t, i) => i > 0 && t.start < tokens[i - 1].end)

  it('a date word inside a #label stays part of the label', () => {
    const r = parseQuickAdd('#follow-up-friday notes', now)
    expect(r.labels).toEqual(['follow-up-friday'])
    expect(r.dueDate).toBeNull()
    expect(r.title).toBe('notes')
    expect(r.tokens.map((t) => t.kind)).toEqual(['label'])
    expect(overlaps(r.tokens)).toBe(false)
  })

  it('a later date outside the label still parses', () => {
    const r = parseQuickAdd('#ship-monday deploy tomorrow', now)
    expect(r.labels).toEqual(['ship-monday'])
    expect(r.dueDate).toBe('2026-12-12')
    expect(overlaps(r.tokens)).toBe(false)
  })

  it.each([["today's"], ['today\u2019s'], ["Monday's"]])('a possessive (%s) is never a date', (word) => {
    const text = `Review ${word} notes`
    const r = parseQuickAdd(text, now)
    expect(r.dueDate).toBeNull()
    expect(r.title).toBe(text)
  })

  it('a date absorbs one directly-following . or ,', () => {
    const r = parseQuickAdd('Meet Wed. with Sam', now)
    expect(r.title).toBe('Meet with Sam')
    expect(r.dueDate).toBe('2026-12-16')
    const c = parseQuickAdd('Call tomorrow, then email', now)
    expect(c.title).toBe('Call then email')
    expect(c.dueDate).toBe('2026-12-12')
  })

  it.each([['tomorrow'], ['#urgent'], ['tomorrow #urgent']])('text that would leave no title (%s) stays the title as typed', (text) => {
    const r = parseQuickAdd(text, now)
    expect(r.title).toBe(text)
    expect(r.dueDate).toBeNull()
    expect(r.labels).toEqual([])
    expect(r.tokens).toEqual([])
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

describe('parseQuickAdd priority', () => {
  it('reads !high, !medium, !med and !low, and takes them out of the title', () => {
    expect(parseQuickAdd('Fix login !high', now)).toMatchObject({ title: 'Fix login', priority: 'high' })
    expect(parseQuickAdd('!med Fix login', now)).toMatchObject({ title: 'Fix login', priority: 'medium' })
    expect(parseQuickAdd('Fix login !Medium', now).priority).toBe('medium')
    expect(parseQuickAdd('Fix login !low tomorrow', now)).toMatchObject({ title: 'Fix login', priority: 'low', dueDate: '2026-12-12' })
  })

  it('marks the priority as a token', () => {
    const text = 'Fix login !high'
    const r = parseQuickAdd(text, now)
    expect(r.tokens.map((t) => text.slice(t.start, t.end))).toEqual(['!high'])
    expect(r.tokens[0].kind).toBe('priority')
  })

  it('takes only the first priority, and leaves other ! words alone', () => {
    expect(parseQuickAdd('Fix !high or !low', now)).toMatchObject({ title: 'Fix or !low', priority: 'high' })
    expect(parseQuickAdd('Wow!high five', now)).toMatchObject({ title: 'Wow!high five', priority: null })
    expect(parseQuickAdd('Fix !higher', now).priority).toBeNull()
    expect(parseQuickAdd('Fix it', now).priority).toBeNull()
  })

  it('keeps a lone priority as the title', () => {
    expect(parseQuickAdd('!high', now)).toMatchObject({ title: '!high', priority: null, tokens: [] })
  })
})

describe('parseQuickAdd more dates', () => {
  it('reads in N days, weeks and months', () => {
    expect(parseQuickAdd('Renew in 3 days', now)).toMatchObject({ title: 'Renew', dueDate: '2026-12-14' })
    expect(parseQuickAdd('Renew in a week', now).dueDate).toBe('2026-12-18')
    expect(parseQuickAdd('Renew in 2 weeks', now).dueDate).toBe('2026-12-25')
    expect(parseQuickAdd('Renew in one month', now).dueDate).toBe('2027-01-11')
    expect(parseQuickAdd('Renew in 1 day', now).dueDate).toBe('2026-12-12')
  })

  it('reads ordinals and day-first dates', () => {
    expect(parseQuickAdd('Pay rent Jan 3rd', now)).toMatchObject({ title: 'Pay rent', dueDate: '2027-01-03' })
    expect(parseQuickAdd('Party Dec 24th', now).dueDate).toBe('2026-12-24')
    expect(parseQuickAdd('Party 24 December', now)).toMatchObject({ title: 'Party', dueDate: '2026-12-24' })
    expect(parseQuickAdd('Pay rent 3rd Jan', now).dueDate).toBe('2027-01-03')
  })

  it('reads next <weekday> as that day of next week', () => {
    // Friday Dec 11: next week starts Monday Dec 14.
    expect(parseQuickAdd('Demo next friday', now)).toMatchObject({ title: 'Demo', dueDate: '2026-12-18' })
    expect(parseQuickAdd('Demo next mon', now).dueDate).toBe('2026-12-14')
    expect(parseQuickAdd('Demo next Sunday', now).dueDate).toBe('2026-12-20')
  })

  it('reads tmrw and tmr', () => {
    expect(parseQuickAdd('Call Sam tmrw', now)).toMatchObject({ title: 'Call Sam', dueDate: '2026-12-12' })
    expect(parseQuickAdd('Call Sam tmr', now).dueDate).toBe('2026-12-12')
  })

  it('keeps day-first May as the verb in lower case, and rejects impossible days', () => {
    expect(parseQuickAdd('We 5 may go', now).dueDate).toBeNull()
    expect(parseQuickAdd('Party 30 Feb', now).dueDate).toBeNull()
  })

  it('still reads next week as next Monday', () => {
    expect(parseQuickAdd('Plan next week', now)).toMatchObject({ title: 'Plan', dueDate: '2026-12-14' })
  })
})

describe('splitQuickAddRanges', () => {
  it('gives each part with where it starts', () => {
    const text = ' milk,  eggs ,bread'
    const parts = splitQuickAddRanges(text)
    expect(parts.map((p) => p.text)).toEqual(['milk', 'eggs', 'bread'])
    for (const p of parts) expect(text.slice(p.start, p.start + p.text.length)).toBe(p.text)
  })

  it('is one trimmed part when there is nothing to split', () => {
    expect(splitQuickAddRanges('  Add milk, eggs ')).toEqual([{ text: 'Add milk, eggs', start: 2 }])
  })
})

describe('planCards', () => {
  const person = (text, label, id = 'u1') => {
    const start = text.indexOf(label)
    return { start, end: start + label.length, kind: 'person', id, label }
  }
  const section = (text, label, id) => {
    const start = text.indexOf(label)
    return { start, end: start + label.length, kind: 'section', id, label }
  }

  it('assigns the people and places the card in the section picked from the @ list', () => {
    const text = 'Fix login @Sam Doing tomorrow !high'
    const [card] = planCards(text, [person(text, '@Sam'), section(text, 'Doing', 'col-doing')], now)
    expect(card).toMatchObject({ title: 'Fix login', assignees: ['Sam'], sectionId: 'col-doing', dueDate: '2026-12-12', priority: 'high', part: text })
  })

  it('gives each part its own people and section', () => {
    const text = 'milk @Sam, eggs Done'
    const cards = planCards(text, [person(text, '@Sam'), section(text, 'Done', 'col-done')], now)
    expect(cards.map((c) => [c.title, c.assignees, c.sectionId])).toEqual([
      ['milk', ['Sam'], null],
      ['eggs', [], 'col-done'],
    ])
  })

  it('does not read a section named like a date as a date', () => {
    const text = 'Plan the launch Today'
    const [card] = planCards(text, [section(text, 'Today', 'col-today')], now)
    expect(card).toMatchObject({ title: 'Plan the launch', dueDate: null, sectionId: 'col-today' })
  })

  it('lists a person once and lets the last section win', () => {
    const text = 'Ship @Sam @Sam To do Done'
    const sam1 = { start: 5, end: 9, kind: 'person', id: 'u1', label: '@Sam' }
    const sam2 = { start: 10, end: 14, kind: 'person', id: 'u1', label: '@Sam' }
    const [card] = planCards(text, [sam1, sam2, section(text, 'To do', 'a'), section(text, 'Done', 'b')], now)
    expect(card).toMatchObject({ title: 'Ship', assignees: ['Sam'], sectionId: 'b' })
  })

  it('keeps a part that is only a mention as typed, with nothing taken from it', () => {
    const text = '@Sam'
    const [card] = planCards(text, [person(text, '@Sam')], now)
    expect(card).toMatchObject({ title: '@Sam', assignees: [], sectionId: null })
  })

  it('ignores card mentions (those make the line an ask)', () => {
    const text = 'Fix login'
    const [card] = planCards(text, [{ start: 0, end: 9, kind: 'card', id: 'c1', label: 'Fix login' }], now)
    expect(card).toMatchObject({ title: 'Fix login', assignees: [], sectionId: null })
  })
})
