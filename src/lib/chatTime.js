import { format, isSameDay, differenceInCalendarDays, differenceInMinutes, startOfDay } from 'date-fns'

// How a chat's time reads in a list (claude.ai's Library, measured
// 2026-12-13). Pure; `now` is injectable for tests.

const asDate = (iso) => {
  if (iso == null || iso === '') return null
  const d = iso instanceof Date ? iso : new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
}

// "2m ago" / "3h ago" today, "Yesterday", then "Dec 4" ("Dec 4, 2025" in
// another year). Used where no day heading says the day.
export function chatWhen(iso, now = new Date()) {
  const d = asDate(iso)
  if (!d) return ''
  if (isSameDay(d, now) || d > now) {
    const m = Math.max(1, differenceInMinutes(now, d))
    return m < 60 ? `${m}m ago` : `${Math.floor(m / 60)}h ago`
  }
  if (differenceInCalendarDays(now, d) === 1) return 'Yesterday'
  return format(d, d.getFullYear() === now.getFullYear() ? 'MMM d' : 'MMM d, yyyy')
}

// Under a day heading the heading says the day: today keeps "3h ago",
// older rows give the clock time.
export function chatTimeUnderDay(iso, now = new Date()) {
  const d = asDate(iso)
  if (!d) return ''
  return isSameDay(d, now) || d > now ? chatWhen(d, now) : format(d, 'h:mm a')
}

// "Today", "Yesterday", "Friday Dec 11" within the week, then "December 4"
// ("December 4, 2025" in another year).
export function chatDayHeading(iso, now = new Date()) {
  const d = asDate(iso)
  if (!d) return ''
  const days = differenceInCalendarDays(now, d)
  if (days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 7) return format(d, 'EEEE MMM d')
  return format(d, d.getFullYear() === now.getFullYear() ? 'MMMM d' : 'MMMM d, yyyy')
}

// Newest-first chats → [{ key, label, items }], one group per calendar day.
export function groupChatsByDay(chats, now = new Date()) {
  const groups = []
  for (const c of chats) {
    const d = asDate(c.updated_at)
    const key = d ? String(startOfDay(d).getTime()) : 'none'
    if (groups.at(-1)?.key !== key) groups.push({ key, label: d ? chatDayHeading(d, now) : '', items: [] })
    groups.at(-1).items.push(c)
  }
  return groups
}
