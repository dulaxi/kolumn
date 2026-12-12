import { fillTemplate } from '../../../lib/composerTools'

// The words a template puts between blanks ('" by '), trimmed to the plain
// words ("by"); a longer run is prose the form does not need.
function words(between) {
  const w = between.replace(/["'.,;:]/g, ' ').trim()
  return w && w.split(/\s+/).length <= 4 ? w : ''
}

/**
 * How a tool reads in command mode, derived from its template: `rows` are
 * the blanks in order, each with the word before it ("by"); `after` is what
 * the template says past the last blank, filled from `values`
 * ("soonest first").
 */
export function commandLayout(tool, values) {
  const parts = tool.prompt.split(/\{(\w+)\}/)
  const rows = []
  let after = ''
  for (let i = 1; i < parts.length; i += 2) {
    const blank = tool.blanks.find((b) => b.key === parts[i])
    if (!blank) continue
    rows.push({ blank, before: rows.length ? words(parts[i - 1]) : '' })
    const tail = parts.slice(i + 1).map((p, j) => (j % 2 ? `{${p}}` : p)).join('')
    after = words(fillTemplate(tail, values))
  }
  return { rows, after }
}

// The short form kept in the recent list: "/sort To do by Priority".
export function commandSummary(tool, values) {
  const { rows } = commandLayout(tool, values)
  return [tool.cmd, ...rows.flatMap((r) => [r.before, values[r.blank.key]])].filter(Boolean).join(' ')
}
