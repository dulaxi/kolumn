// The board composer's tool catalog and prompt building. Pure: icons are
// Phosphor component *names* (the UI resolves them), nothing here imports React.

const SORT_FIELD = {
  Priority: { order: 'highest first' },
  Title: { order: 'A to Z' },
  Assignee: { order: 'grouped by person' },
}
const DEFAULT_ORDER = 'soonest first'

const SORT_BLANKS = [
  { key: 'column', kind: 'column' },
  { key: 'field', kind: 'choice', options: ['Due date', 'Priority', 'Assignee', 'Title'], default: 'Due date' },
]

// {order} is derived from {field} (see fillTemplate); the rest come from `values`.
export const TOOL_GROUPS = [
  { group: 'Organize', items: [
    // `local`: done on the board itself, no AI (useArrange).
    { cmd: '/sort', label: 'Sort cards', hint: 'By due date, priority or assignee', icon: 'ArrowsDownUp', blanks: SORT_BLANKS, local: 'sort',
      prompt: 'Sort the cards in "{column}" by {field}, {order}.' },
    { cmd: '/group', label: 'Group cards', hint: 'Same label, person or priority together', icon: 'Rows', local: 'group',
      blanks: [{ key: 'by', kind: 'choice', options: ['Label', 'Assignee', 'Priority'] }],
      prompt: 'Group the cards on this board by {by}.' },
    { cmd: '/tidy', label: 'Tidy board', hint: 'Merge duplicates, fix stray labels', icon: 'Broom', blanks: [],
      prompt: 'Tidy this board: merge duplicate cards and fix stray labels.' },
  ] },
  { group: 'Plan', items: [
    { cmd: '/week', label: 'Plan my week', hint: 'Spread work across the next 5 days', icon: 'CalendarCheck', blanks: [],
      prompt: 'Plan my week: spread the open cards across the next 5 days by setting due dates.' },
    { cmd: '/breakdown', label: 'Break down a card', hint: 'Turn it into a checklist', icon: 'ListChecks',
      blanks: [{ key: 'card', kind: 'card' }],
      prompt: 'Break down card "{card}" into a checklist.' },
    { cmd: '/triage', label: 'Triage overdue', hint: 'Reschedule, reassign or drop', icon: 'Warning', blanks: [],
      prompt: 'Triage overdue cards: reschedule, reassign or suggest dropping them.' },
  ] },
  { group: 'Report', items: [
    { cmd: '/standup', label: 'Stand-up summary', hint: 'What moved since yesterday', icon: 'ClipboardText', blanks: [],
      prompt: 'Write a stand-up summary of what moved on this board since yesterday.' },
    { cmd: '/today', label: 'What changed today', hint: 'Everyone’s edits, in one list', icon: 'ClockCounterClockwise', blanks: [],
      prompt: 'List what changed on this board today.' },
  ] },
]

const BUILT_IN = TOOL_GROUPS.flatMap((g) => g.items)

// Prefix on the command first, then a substring of the label; user tools lead.
export function findTools(query, userTools = []) {
  const q = (query || '').trim().toLowerCase()
  const word = q.replace(/^\//, '')
  const rank = (tools) => {
    if (!q) return tools
    const prefix = tools.filter((t) => t.cmd.toLowerCase().startsWith(word ? `/${word}` : '/'))
    const rest = tools.filter((t) => !prefix.includes(t) && word && t.label.toLowerCase().includes(word))
    return [...prefix, ...rest]
  }
  return [...rank(userTools), ...rank(BUILT_IN)]
}

// A title inside the prompt's double quotes: its own quotes are escaped so
// the title can't end the quote early.
const escapeQuotes = (title) => String(title).replace(/"/g, '\\"')
const quoted = (title) => `"${escapeQuotes(title)}"`

export function fillTemplate(template, values = {}) {
  const field = values.field ?? ''
  const order = (SORT_FIELD[field] || {}).order ?? DEFAULT_ORDER
  // {column} and {card} sit inside the templates' double quotes.
  const titles = {}
  for (const key of ['column', 'card']) if (values[key] != null) titles[key] = escapeQuotes(values[key])
  const vars = { ...values, ...titles, field: String(field).toLowerCase(), by: String(values.by ?? '').toLowerCase(), order }
  return template.replace(/\{(\w+)\}/g, (_, key) => (vars[key] ?? ''))
}

// The text with mentions rendered inline and the command token dropped.
function renderText(text, entities) {
  const sorted = [...entities].sort((a, b) => a.start - b.start)
  let out = ''
  let at = 0
  for (const e of sorted) {
    if (e.start < at) continue
    out += text.slice(at, e.start)
    if (e.kind === 'card') out += `card ${quoted(e.label)}`
    else if (e.kind === 'person') out += `@${e.label.replace(/^@/, '')}`
    else if (e.kind === 'section') out += `section ${quoted(e.label)}`
    at = e.end
  }
  return (out + text.slice(at)).replace(/\s+/g, ' ').trim()
}

const quoteList = (titles) => titles.map(quoted).join(', ')

export function buildPrompt({ tool, values, text = '', entities = [], scope = 'board', mode = 'auto', selectedTitles = [], contextCards = [], files = [] }) {
  void mode // 'ask' changes nothing in the prompt; the UI handles it
  const typed = renderText(text, entities)
  const parts = []
  if (tool) {
    parts.push(fillTemplate(tool.prompt, values))
    const hasCommand = entities.some((e) => e.kind === 'command')
    // A bare "/sort" typed without a token is the command itself, not free text.
    if (typed && !(!hasCommand && typed === tool.cmd)) parts.push(typed)
  } else if (typed) {
    parts.push(typed)
  }
  if (contextCards.length) parts.push(`About these cards: ${quoteList(contextCards)}.`)
  if (scope === 'selected' && selectedTitles.length) parts.push(`Only change the selected cards: ${quoteList(selectedTitles)}.`)
  else if (scope === 'all') parts.push('You may change cards on any of my boards.')
  if (files.length) parts.push(`Attached files: ${files.join(', ')}.`)
  return parts.join(' ')
}
