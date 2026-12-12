import { addDays, endOfWeek, format, startOfDay } from 'date-fns'
import { dueDay } from '../utils/dateUtils'

export const dayKey = (d) => format(d, 'yyyy-MM-dd')

// Today through the coming Sunday, inclusive (a Sunday is just itself).
export function weekRange(now) {
  const today = startOfDay(now)
  const sunday = today.getDay() === 0 ? today : endOfWeek(today, { weekStartsOn: 1 })
  return { from: dayKey(today), to: dayKey(sunday) }
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const WORD = '[\\p{L}\\p{N}_-]+'
const BEFORE = '(?<![\\p{L}\\p{N}_#])'
const AFTER = '(?![\\p{L}\\p{N}_])'
const phrase = (src) => new RegExp(`${BEFORE}${src}${AFTER}`, 'iu')

// Whether `text` names `words` as a whole phrase (case-insensitive, unicode
// word boundaries, any run of spaces between words).
export const namesPhrase = (text, words) =>
  Boolean(words?.trim()) && phrase(escapeRe(words.trim()).replace(/\s+/g, '\\s+')).test(text)

// Whether `text` names a column by its bare title ("what's in progress") at
// least once not as a destination ("move it to In progress"). Checks the text
// before each match instead of a lookbehind, which older Safari rejects.
function namedAlone(text, words) {
  for (const m of text.matchAll(new RegExp(`${BEFORE}${words}${AFTER}`, 'giu'))) {
    if (!/\b(?:to|into)\s+$/i.test(text.slice(0, m.index))) return true
  }
  return false
}

const DUE_TODAY = phrase('due\\s+today')
const DUE_TOMORROW = phrase('due\\s+tomorrow')
const DUE_WEEK = phrase('due\\s+this\\s+week')
const OVERDUE = phrase('overdue')
const TAGGED = new RegExp(`${BEFORE}tagged\\s+#?(${WORD})`, 'giu')
const HASH = new RegExp(`(?<=^|\\s)#(${WORD})`, 'gu')
const ASSIGNED = new RegExp(`${BEFORE}(?:assigned\\s+to|for)\\s+@?(${WORD})`, 'giu')

function assigneeNames(card) {
  const names = Array.isArray(card.assignees) ? card.assignees : []
  const all = card.assignee_name ? [...names, card.assignee_name] : names
  return all.filter(Boolean).map((n) => String(n).toLowerCase())
}

// Ids of the cards the text refers to; several phrases AND together and no
// phrase at all means no match. Pure; see makePreviewMatcher for the memo.
export function matchPreview(text, cards, ctx) {
  const { columns = [], labelsByCard = new Map(), now = new Date() } = ctx || {}
  const today = dayKey(now)
  const tomorrow = dayKey(addDays(startOfDay(now), 1))
  const week = weekRange(now)
  const tests = []

  if (DUE_TODAY.test(text)) tests.push((c) => dueDay(c.due_date) === today)
  if (DUE_TOMORROW.test(text)) tests.push((c) => dueDay(c.due_date) === tomorrow)
  if (DUE_WEEK.test(text)) tests.push((c) => (() => { const d = dueDay(c.due_date); return !!d && d >= week.from && d <= week.to })())
  if (OVERDUE.test(text)) tests.push((c) => (() => { const d = dueDay(c.due_date); return !!d && d < today })())

  const labels = new Set()
  for (const m of text.matchAll(TAGGED)) labels.add(m[1].toLowerCase())
  for (const m of text.matchAll(HASH)) labels.add(m[1].toLowerCase())
  for (const label of labels) {
    tests.push((c) => (labelsByCard.get(c.id) || []).some((l) => l.toLowerCase() === label))
  }

  for (const m of text.matchAll(ASSIGNED)) {
    const who = m[1].toLowerCase()
    tests.push((c) => assigneeNames(c).some((n) => n === who || n.split(/\s+/).includes(who)))
  }

  const namedColumns = new Set()
  for (const col of columns) {
    const title = col.title?.trim()
    if (!title) continue
    const words = escapeRe(title).replace(/\s+/g, '\\s+')
    // "in To do" names a column; a title that itself starts with "In " (In
    // progress) is also named by the title alone ("what's in progress") unless
    // it is the destination ("move it to In progress").
    if (phrase(`in\\s+${words}`).test(text) || (/^in\s/i.test(title) && namedAlone(text, words))) {
      namedColumns.add(col.id)
    }
  }
  if (namedColumns.size) tests.push((c) => namedColumns.has(c.column_id))

  if (!tests.length) return []
  const boardColumns = new Set(columns.map((c) => c.id))
  return cards
    .filter((c) => boardColumns.has(c.column_id))
    .filter((c) => !c.completed || namedColumns.has(c.column_id))
    .filter((c) => tests.every((t) => t(c)))
    .map((c) => c.id)
}

// A one-slot memo: the same cards/columns/labels (by reference), the same
// day and the same text give back the very same array, so a caller can skip
// re-rendering when nothing changed.
export function makePreviewMatcher() {
  let last = null
  return function preview(text, cards, ctx = {}) {
    const day = dayKey(ctx.now ?? new Date())
    if (
      last &&
      last.text === text &&
      last.cards === cards &&
      last.columns === ctx.columns &&
      last.labelsByCard === ctx.labelsByCard &&
      last.day === day
    ) {
      return last.result
    }
    const result = matchPreview(text, cards, ctx)
    last = { text, cards, columns: ctx.columns, labelsByCard: ctx.labelsByCard, day, result }
    return result
  }
}
