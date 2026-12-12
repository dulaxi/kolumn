import { format, parseISO } from 'date-fns'

// The quiet line under the bar: what Enter will do with what's typed (or null).
export default function statusLine({ agent, empty, running, intent, firstColumn, parts, single, labelText, slash = false }) {
  if (agent.answer && empty) return 'Type to ask a follow-up · Esc to clear'
  if (agent.armed && !running) return 'Enter again to run'
  if (empty || running || slash) return null
  if (intent === 'ask') return 'Ask Kolumn'
  if (firstColumn && parts.length > 1) return `${parts.length} new cards in ${firstColumn.title}`
  if (firstColumn && single) {
    let line = `New card in ${firstColumn.title}`
    if (single.dueDate) line += ` · ${format(parseISO(single.dueDate), 'EEE, MMM d')}`
    for (const l of single.labels) line += ` · ${labelText(l)}`
    return line
  }
  return null
}
