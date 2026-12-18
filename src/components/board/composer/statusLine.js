import { format, parseISO } from 'date-fns'

const PRIORITY_TEXT = { high: 'High priority', medium: 'Medium priority', low: 'Low priority' }

// The quiet line under the bar: what Enter will do with what's typed (or null).
// `planned` is planCards' output; `columnFor` says which section a card goes to.
export default function statusLine({ agent, empty, running, intent, planned, columnFor, labelText, slash = false }) {
  if (agent.answer && empty) return 'Type to ask a follow-up · Esc to clear'
  if (agent.armed && !running) return 'Enter again to run'
  if (empty || running || slash) return null
  if (intent === 'ask') return 'Ask Kolumn'
  if (!planned.length || planned.some((card) => !columnFor(card))) return null
  if (planned.length > 1) {
    const into = new Set(planned.map((card) => columnFor(card).title))
    return into.size === 1 ? `${planned.length} new cards in ${[...into][0]}` : `${planned.length} new cards`
  }
  const [card] = planned
  let line = `New card in ${columnFor(card).title}`
  if (card.dueDate) line += ` · ${format(parseISO(card.dueDate), 'EEE, MMM d')}`
  if (card.priority) line += ` · ${PRIORITY_TEXT[card.priority]}`
  for (const l of card.labels) line += ` · ${labelText(l)}`
  for (const name of card.assignees) line += ` · @${name}`
  return line
}
