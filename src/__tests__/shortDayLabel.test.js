import { describe, it, expect } from 'vitest'
import { shortDayLabel } from '../utils/dateUtils'

// Project and board tiles' "last edited" chip: one short word or date, so it
// never wraps (owner, 2026-12-13; was "less than a minute ago").
describe('shortDayLabel', () => {
  const now = new Date(2026, 11, 13, 15, 0)
  it('says Today, Yesterday, then the month and day', () => {
    expect(shortDayLabel(new Date(2026, 11, 13, 14, 59), now)).toBe('Today')
    expect(shortDayLabel(new Date(2026, 11, 12, 9, 0), now)).toBe('Yesterday')
    expect(shortDayLabel(new Date(2026, 11, 9), now)).toBe('Dec 9')
  })
  it('names the year, not the day, for an earlier year', () => {
    expect(shortDayLabel(new Date(2025, 2, 4), now)).toBe('Mar 2025')
  })
  it('takes an ISO string and returns empty for nothing or junk', () => {
    expect(shortDayLabel('2026-12-13T10:00:00', now)).toBe('Today')
    expect(shortDayLabel(null, now)).toBe('')
    expect(shortDayLabel('not a date', now)).toBe('')
  })
})
