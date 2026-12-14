import { describe, test, expect } from 'vitest'
import { chatWhen, chatTimeUnderDay, chatDayHeading, groupChatsByDay } from '../lib/chatTime'

// Local-time instants so the tests read the same in any time zone.
const now = new Date(2026, 11, 13, 15, 0) // Sunday Dec 13 2026, 3:00 PM
const at = (y, mo, d, h = 12, mi = 0) => new Date(y, mo, d, h, mi).toISOString()

describe('chatTime', () => {
  test('chatWhen: minutes and hours today, Yesterday, then the date', () => {
    expect(chatWhen(at(2026, 11, 13, 14, 58), now)).toBe('2m ago')
    expect(chatWhen(at(2026, 11, 13, 14, 59, 59), now)).toBe('1m ago')
    expect(chatWhen(at(2026, 11, 13, 12, 0), now)).toBe('3h ago')
    expect(chatWhen(at(2026, 11, 12, 23, 0), now)).toBe('Yesterday')
    expect(chatWhen(at(2026, 11, 4), now)).toBe('Dec 4')
    expect(chatWhen(at(2025, 11, 4), now)).toBe('Dec 4, 2025')
    expect(chatWhen(null, now)).toBe('')
    expect(chatWhen('nope', now)).toBe('')
  })
  test('chatTimeUnderDay: today stays relative, older days give the clock', () => {
    expect(chatTimeUnderDay(at(2026, 11, 13, 12, 0), now)).toBe('3h ago')
    expect(chatTimeUnderDay(at(2026, 11, 11, 21, 58), now)).toBe('9:58 PM')
  })
  test('chatDayHeading: Today, Yesterday, weekday this week, then the date', () => {
    expect(chatDayHeading(at(2026, 11, 13), now)).toBe('Today')
    expect(chatDayHeading(at(2026, 11, 12), now)).toBe('Yesterday')
    expect(chatDayHeading(at(2026, 11, 11), now)).toBe('Friday Dec 11')
    expect(chatDayHeading(at(2026, 11, 4), now)).toBe('December 4')
    expect(chatDayHeading(at(2025, 10, 23), now)).toBe('November 23, 2025')
  })
  test('groupChatsByDay keeps order and splits on the calendar day', () => {
    const chats = [
      { id: 1, updated_at: at(2026, 11, 13, 14) },
      { id: 2, updated_at: at(2026, 11, 13, 9) },
      { id: 3, updated_at: at(2026, 11, 12, 22) },
      { id: 4, updated_at: at(2026, 11, 4) },
    ]
    expect(groupChatsByDay(chats, now).map((g) => [g.label, g.items.map((c) => c.id)])).toEqual([
      ['Today', [1, 2]],
      ['Yesterday', [3]],
      ['December 4', [4]],
    ])
  })
})
