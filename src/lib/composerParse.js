import { addDays, addWeeks, addMonths, nextMonday, format, isBefore, startOfDay } from 'date-fns'

export const ASK_VERBS = ['move', 'sort', 'delete', 'remove', 'archive', 'rename', 'assign', 'reorder', 'group', 'tidy', 'clean', 'summarize', 'summarise', 'plan', 'find', 'show', 'list', 'what', 'which', 'who', 'when', 'how', 'why', 'can', 'could', 'should']

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const WEEKDAY_FULL = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const MONTH_FORMS = [
  ['january', 'jan'], ['february', 'feb'], ['march', 'mar'], ['april', 'apr'],
  ['may'], ['june', 'jun'], ['july', 'jul'], ['august', 'aug'],
  ['september', 'sept', 'sep'], ['october', 'oct'], ['november', 'nov'], ['december', 'dec'],
]

const MONTH_ALT = MONTH_FORMS.flat().join('|')
const DAY_ALT = WEEKDAY_FULL.concat(WEEKDAYS).join('|')
const ORDINAL = '(?:st|nd|rd|th)?'
// Whole word: not glued to letters/digits, not the start of a domain
// ("Monday.com") and not a possessive ("today's", "Monday’s").
const BEFORE = '(?<![\\p{L}\\p{N}_#!])'
const AFTER = "(?![\\p{L}\\p{N}_]|\\.\\p{L}|['’]\\p{L})"
// One directly-following . or , goes with the date ("Meet Wed. with Sam").
const TRAILING = '(?:[.,](?=\\s|$))?'
// The forms, longest first where two could start at the same word
// ("next week" before "next friday", "Mar 5" before "Mar").
const DATE_RE = new RegExp(
  `${BEFORE}(?:` +
    '(?<rel>today|tonight|tomorrow|tmrw|tmr|next\\s+week)' +
    '|in\\s+(?<n>a|an|one|\\d{1,3})\\s+(?<unit>days?|weeks?|months?)' +
    `|next\\s+(?<nextDay>${DAY_ALT})` +
    `|(?<mon>${MONTH_ALT})\\s+(?<md>\\d{1,2})${ORDINAL}(?!\\d)` +
    `|(?<dm>\\d{1,2})${ORDINAL}\\s+(?<mon2>${MONTH_ALT})` +
    `|(?<day>${DAY_ALT})` +
  `)${AFTER}${TRAILING}`,
  'giu',
)
const LABEL_RE = /(?<=^|\s)#([\p{L}\p{N}_-]+)/gu
// !high, !medium (or !med), !low — the card's priority.
const PRIORITY_RE = /(?<=^|\s)!(high|medium|med|low)(?![\p{L}\p{N}_])/giu
const PRIORITY_WORD = { high: 'high', medium: 'medium', med: 'medium', low: 'low' }

function monthIndex(word) {
  const w = word.toLowerCase()
  return MONTH_FORMS.findIndex((forms) => forms.includes(w))
}

// The next date with this month and day, from today on (this year or next).
function monthDay(monthWord, dayText, today) {
  // "may" in lower case is the verb ("we may 5x it"), not the month.
  if (monthWord.toLowerCase() === 'may' && monthWord[0] !== 'M') return null
  const month = monthIndex(monthWord)
  const day = Number(dayText)
  for (const year of [today.getFullYear(), today.getFullYear() + 1]) {
    const d = new Date(year, month, day)
    if (d.getMonth() !== month) return null // e.g. Feb 30
    if (!isBefore(d, today)) return d
  }
  return null
}

const weekdayIndex = (word) => WEEKDAYS.indexOf(word.toLowerCase().slice(0, 3))

function resolveDate(match, now) {
  const g = match.groups
  const today = startOfDay(now)
  if (g.rel) {
    const lower = g.rel.toLowerCase().replace(/\s+/g, ' ')
    if (lower === 'today' || lower === 'tonight') return today
    if (lower === 'next week') return nextMonday(today)
    return addDays(today, 1) // tomorrow, tmrw, tmr
  }
  if (g.unit) {
    const n = /^\d+$/.test(g.n) ? Number(g.n) : 1
    const unit = g.unit.toLowerCase()
    if (unit.startsWith('day')) return addDays(today, n)
    if (unit.startsWith('week')) return addWeeks(today, n)
    return addMonths(today, n)
  }
  // "next friday" is the Friday of next week (the week that starts next Monday).
  if (g.nextDay) return addDays(nextMonday(today), (weekdayIndex(g.nextDay) + 6) % 7)
  if (g.mon) return monthDay(g.mon, g.md, today)
  if (g.mon2) return monthDay(g.mon2, g.dm, today)
  const target = weekdayIndex(g.day)
  if (target === -1) return null
  return addDays(today, ((target - today.getDay() + 6) % 7) + 1)
}

export function parseQuickAdd(text, now) {
  const tokens = []

  const labels = []
  for (const m of text.matchAll(LABEL_RE)) {
    const label = m[1].toLowerCase()
    if (!labels.includes(label)) labels.push(label)
    tokens.push({ start: m.index, end: m.index + m[0].length, kind: 'label' })
  }

  // The first priority counts; a later one stays in the title.
  let priority = null
  for (const m of text.matchAll(PRIORITY_RE)) {
    priority = PRIORITY_WORD[m[1].toLowerCase()]
    tokens.push({ start: m.index, end: m.index + m[0].length, kind: 'priority' })
    break
  }

  // A date word inside a label ("#follow-up-friday") belongs to the label.
  const taken = (start, end) => tokens.some((t) => start < t.end && end > t.start)
  let dueDate = null
  for (const m of text.matchAll(DATE_RE)) {
    if (taken(m.index, m.index + m[0].length)) continue
    const d = resolveDate(m, now)
    if (!d) continue
    dueDate = format(d, 'yyyy-MM-dd')
    tokens.push({ start: m.index, end: m.index + m[0].length, kind: 'date' })
    break
  }

  tokens.sort((a, b) => a.start - b.start)
  let title = ''
  let cursor = 0
  for (const t of tokens) {
    title += text.slice(cursor, t.start)
    cursor = t.end
  }
  title += text.slice(cursor)
  title = title.replace(/ {2,}/g, ' ').trim()

  // Nothing left to call the card ("tomorrow", "#urgent"): the text as typed
  // is the title, with no date, label or priority taken out of it.
  if (!title) return { title: text.replace(/ {2,}/g, ' ').trim(), dueDate: null, labels: [], priority: null, tokens: [] }

  return { title, dueDate, labels, priority, tokens }
}

// The parts of the bar that become cards, each with where it starts in the
// text: one per line, or one per comma (unless a part reads like a request:
// "add milk, eggs"). One part when there is nothing to split.
export function splitQuickAddRanges(text) {
  const ranges = (sep) => {
    const out = []
    let offset = 0
    for (const seg of text.split(sep)) {
      const part = seg.trim()
      if (part) out.push({ text: part, start: offset + (seg.length - seg.trimStart().length) })
      offset += seg.length + 1
    }
    return out
  }
  let parts = null
  if (text.includes('\n')) {
    parts = ranges('\n')
  } else if (text.includes(',')) {
    const candidate = ranges(',')
    const commandStart = /^(add|create|make|new\s|i\s+(?:need|want|would|'d))\b/i
    if (!candidate.some((p) => commandStart.test(p.text))) parts = candidate
  }
  if (parts && parts.length > 1) return parts
  return [{ text: text.trim(), start: text.length - text.trimStart().length }]
}

export function splitQuickAdd(text) {
  return splitQuickAddRanges(text).map((p) => p.text)
}

// The cards a card-add line makes. Each part is read on its own, and the
// people and section picked from the @ list inside it go with that card: a
// person assigns it, a section is where it goes (the last one wins). A part
// with nothing else in it keeps its text as the title, as parseQuickAdd does.
// `part` is the text as typed, to put back in the bar if adding it fails.
export function planCards(text, entities = [], now = new Date()) {
  return splitQuickAddRanges(text).map(({ text: part, start }) => {
    const end = start + part.length
    const mine = entities.filter((e) => (e.kind === 'person' || e.kind === 'section') && e.start >= start && e.end <= end)
    let blanked = part
    for (const e of mine) {
      blanked = blanked.slice(0, e.start - start) + ' '.repeat(e.end - e.start) + blanked.slice(e.end - start)
    }
    if (!blanked.trim()) return { ...parseQuickAdd(part, now), assignees: [], sectionId: null, part }
    const parsed = parseQuickAdd(blanked, now)
    const assignees = []
    for (const e of mine) {
      const name = e.label.replace(/^@/, '')
      if (e.kind === 'person' && name && !assignees.includes(name)) assignees.push(name)
    }
    const section = mine.filter((e) => e.kind === 'section').at(-1)
    return { ...parsed, assignees, sectionId: section?.id ?? null, part }
  })
}

export function guessIntent(text) {
  const t = text.trim()
  if (t.endsWith('?')) return 'ask'
  const first = t.split(/\s+/)[0]?.toLowerCase()
  return ASK_VERBS.includes(first) ? 'ask' : 'card'
}
