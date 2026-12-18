import { format, isToday, isYesterday, parseISO } from 'date-fns'

// Activity feed vocabulary. Groups drive the modal's filter chips; every
// action logActivity can write MUST appear in exactly one group (the
// constants test enforces this).
export const PAGE_SIZE = 200
// An agent session's timeline (the session panel) pages by 50.
export const SESSION_PAGE_SIZE = 50

export const ACTIVITY_GROUPS = [
  { key: 'created', label: 'Created', actions: ['created', 'duplicated'] },
  { key: 'moved', label: 'Moved', actions: ['moved'] },
  { key: 'edited', label: 'Edited', actions: ['renamed', 'updated_priority', 'updated_assignee', 'updated_due_date', 'icon_changed', 'description_edited', 'checklist_added'] },
  { key: 'completed', label: 'Completed', actions: ['completed', 'reopened', 'checklist_completed'] },
  { key: 'deleted', label: 'Deleted', actions: ['deleted', 'archived', 'unarchived'] },
  { key: 'labels', label: 'Labels', actions: ['label_added', 'label_removed'] },
  { key: 'files', label: 'Files', actions: ['attached'] },
  // An agent session's own lines (the MCP edge function's card ops), plus the
  // person's dismiss of what it asked or reported.
  { key: 'agent', label: 'Agent', actions: ['started', 'note', 'files', 'tests', 'asked', 'dismissed', 'failed', 'outcome'] },
]

export const VERB_PHRASES = {
  created: 'created',
  duplicated: 'duplicated',
  moved: 'moved',
  renamed: 'renamed',
  updated_priority: 'set priority on',
  updated_assignee: 'assigned',
  updated_due_date: 'set deadline on',
  icon_changed: 'changed icon of',
  description_edited: 'edited description of',
  checklist_added: 'added checklist item to',
  completed: 'completed',
  reopened: 'reopened',
  checklist_completed: 'checked off item on',
  deleted: 'deleted',
  archived: 'archived',
  unarchived: 'restored',
  label_added: 'labeled',
  label_removed: 'unlabeled',
  attached: 'attached file to',
  started: 'started work on',
  note: 'left a note on',
  files: 'edited files on',
  tests: 'ran tests on',
  asked: 'asked you about',
  dismissed: 'dismissed a flag on',
  failed: 'reported a failure on',
  outcome: 'finished',
}

// The detail shown after the verb. An agent's move stores only the target
// column's title; the app's stores "From → To".
export function activityDetail(row) {
  const detail = row?.detail ?? null
  if (row?.action === 'moved' && detail && !detail.includes(' → ')) return `to ${detail}`
  return detail
}

// Day groups for an activity list (the activity dialog, an agent's
// timeline): a row's day key, and its heading — Today, Yesterday, then
// "Dec 15" (with the year when it isn't this one).
export function activityDayKey(iso) {
  return format(parseISO(iso), 'yyyy-MM-dd')
}

export function activityDayLabel(iso) {
  const d = parseISO(iso)
  if (isToday(d)) return 'Today'
  if (isYesterday(d)) return 'Yesterday'
  const label = format(d, 'MMM d')
  return d.getFullYear() === new Date().getFullYear() ? label : `${label}, ${d.getFullYear()}`
}

// A day group's heading (mono, uppercase, secondary).
export const ACTIVITY_DAY_HEADING = 'pt-3 pb-1 font-mono text-micro uppercase tracking-wide text-[var(--text-secondary)]'
