import { addDays, addMonths, addWeeks, format, isPast, isSameDay, isSameYear, isToday, isTomorrow, isYesterday, parseISO, subDays } from 'date-fns'

// Parse a due_date value into a Date in the user's LOCAL timezone.
//
// `cards.due_date` is semantically a CALENDAR DATE in this app — the user
// never picks a time of day. The DB column is `timestamptz`, however, so a
// write of "2026-05-14" comes back from Postgres as
// "2026-05-14T00:00:00+00:00" (UTC midnight). Both `parseISO()` and
// `new Date(str)` would then represent this as the previous calendar day in
// local time for users west of UTC.
//
// Fix: extract just the YYYY-MM-DD prefix from any incoming value and
// construct the Date via `new Date(year, month-1, day)` — always local
// midnight. The time portion of timestamptz strings is discarded as noise
// because it has no semantic value in this app.
export function parseDueDate(value) {
  if (value instanceof Date) return value
  if (typeof value !== 'string') return null
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (m) {
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  }
  // Defensive fallback for any non-ISO-shaped string the model might emit
  return parseISO(value)
}

// The local calendar day ('yyyy-MM-dd') of a due_date in any shape the app
// sees: a bare date, a timestamptz echo, or a Date. null when empty.
export function dueDay(value) {
  if (!value) return null
  const d = parseDueDate(value)
  return d && !Number.isNaN(d.getTime()) ? format(d, 'yyyy-MM-dd') : null
}

// Today as a local calendar day ('yyyy-MM-dd'). Not toISOString(), which is
// the UTC day: a day early or late for anyone far from UTC in the evening or
// morning.
export function localToday(now = new Date()) {
  return format(now, 'yyyy-MM-dd')
}

// recurrence_unit is 'days' | 'weeks' | 'months' (schema check).
export function addRecurrenceInterval(date, interval, unit) {
  if (unit === 'months') return addMonths(date, interval)
  if (unit === 'weeks') return addWeeks(date, interval)
  return addDays(date, interval)
}

export function groupCardsByDate(cards) {
  const map = {}
  Object.values(cards).forEach((card) => {
    if (!card.due_date) return
    const dateKey = format(parseDueDate(card.due_date), 'yyyy-MM-dd')
    if (!map[dateKey]) map[dateKey] = []
    map[dateKey].push(card)
  })
  return map
}

export function getCardsForDate(cardsByDate, day) {
  if (!day) return []
  const key = format(day, 'yyyy-MM-dd')
  return cardsByDate[key] || []
}

export function formatDueDateLabel(date, { long = false } = {}) {
  if (!date) return ''
  const d = typeof date === 'string' ? parseDueDate(date) : date
  if (isToday(d)) return 'Today'
  if (isYesterday(d)) return 'Yesterday'
  if (isTomorrow(d)) return 'Tomorrow'
  return format(d, long ? 'MMM d, yyyy' : 'MMM d')
}

// A timestamp as one short word or date: "Today", "Yesterday", "Dec 9", or
// "Mar 2025" for an earlier year. For chips that must not wrap, like a
// project or board tile's "last edited" (owner, 2026-12-13; it read "less
// than a minute ago"). Unlike due dates, this is a real moment, so the
// string is parsed as-is, not cut to its calendar date.
export function shortDayLabel(value, now = new Date()) {
  if (!value) return ''
  const d = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  if (isSameDay(d, now)) return 'Today'
  if (isSameDay(d, subDays(now, 1))) return 'Yesterday'
  return format(d, isSameYear(d, now) ? 'MMM d' : 'MMM yyyy')
}

export function dueDateColorClass(date) {
  if (!date) return 'text-[var(--text-muted)]'
  const d = typeof date === 'string' ? parseDueDate(date) : date
  if (isYesterday(d) || (isPast(d) && !isToday(d))) return 'text-[var(--color-copper)] font-medium'
  if (isToday(d)) return 'text-[var(--color-honey)] font-medium'
  if (isTomorrow(d)) return 'text-[var(--color-lime-dark)] font-medium'
  return 'text-[var(--text-muted)]'
}

// Due-date hue: copper (overdue) / honey (today) / lime (later) as text +
// border colour. Since card-face B (2026-12-07) the chips are neutral
// CARD_CHIPs and this colours only their calendar icon.
export function dueDateOutlineClass(date) {
  if (!date) return 'text-[var(--text-muted)] border-[var(--ink-soft)]/20'
  const d = typeof date === 'string' ? parseDueDate(date) : date
  if (isYesterday(d) || (isPast(d) && !isToday(d))) return 'text-[var(--color-copper)] border-[var(--color-copper)]/30'
  // Today and later take honey's and lime's text shades: the base hues are
  // ~2.2:1 on white, under the 3:1 an icon needs (audit A15).
  if (isToday(d)) return 'text-[var(--text-warning)] border-[var(--text-warning)]/30'
  return 'text-[var(--accent-lime-text)] border-[var(--accent-lime-text)]/30'
}

// The due state in words, for what the icon's hue says (audit A6, WCAG
// 1.4.1): 'overdue', 'today' or null. Same days as dueDateOutlineClass.
export function dueDateStatus(date) {
  if (!date) return null
  const d = typeof date === 'string' ? parseDueDate(date) : date
  if (isYesterday(d) || (isPast(d) && !isToday(d))) return 'overdue'
  if (isToday(d)) return 'today'
  return null
}
