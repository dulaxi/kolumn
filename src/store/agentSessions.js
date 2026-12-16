// Agent sessions, as the app reads them. Pure: no store, no network. Field
// names are the DB's (snake_case) — these rows are shown as they are stored.

export const TOOL_LABEL = { 'claude-code': 'Claude Code', codex: 'Codex', chatgpt: 'ChatGPT', other: 'Agent' }

// A working session with no write for this long reads as "quiet".
export const QUIET_MS = 10 * 60 * 1000

const values = (x) => (Array.isArray(x) ? x : Object.values(x || {}))
const byNewest = (a, b) => Date.parse(b.updated_at || 0) - Date.parse(a.updated_at || 0)

// The session's boards that are still active, oldest first. `boards` is the
// board store's map (archived boards live apart, but an archived_at row passed
// in is left out as well).
export function sessionBoards(session, boards) {
  return values(boards)
    .filter((b) => b.agent_session_id === session.id && !b.archived_at)
    .sort((a, b) => Date.parse(a.created_at || 0) - Date.parse(b.created_at || 0))
}

// Sessions that still have at least one active board.
export function visibleSessions(sessions, boards) {
  return values(sessions).filter((s) => sessionBoards(s, boards).length > 0)
}

// 'waiting' | 'working' | 'quiet' | 'done' | 'stopped'. Waiting (the agent
// asked for you, or cards need you) wins over everything but stopped: a
// finished agent can still flag a card "check this". A session you stopped no
// longer calls you.
export function sessionState(session, now = Date.now()) {
  if (session.status === 'stopped') return 'stopped'
  if (session.waiting_for || session.needs_you_count > 0) return 'waiting'
  if (session.status === 'done') return 'done'
  return now - Date.parse(session.updated_at) >= QUIET_MS ? 'quiet' : 'working'
}

const GROUPS = [
  { key: 'waiting', label: 'Needs you' },
  { key: 'active', label: 'Working' },
  { key: 'finished', label: 'Finished' },
]
const groupOf = { waiting: 'waiting', working: 'active', quiet: 'active', done: 'finished', stopped: 'finished' }

export function groupSessions(list, now = Date.now()) {
  const items = [...values(list)].sort(byNewest)
  return GROUPS
    .map((g) => ({ ...g, items: items.filter((s) => groupOf[sessionState(s, now)] === g.key) }))
    .filter((g) => g.items.length > 0)
}

// Everything asking for the person: cards marked needs-you, plus one per
// session that is waiting on an answer. Stopped sessions don't count, matching
// the "Needs you" group.
export function needsYouTotal(list) {
  return values(list).filter((s) => s.status !== 'stopped').reduce((n, s) => n + (s.needs_you_count || 0) + (s.waiting_for ? 1 : 0), 0)
}

// Where a session opens: its project when it spread over several boards,
// otherwise its (first) board.
export function sessionHref(session, boards) {
  const own = sessionBoards(session, boards)
  if (own.length > 1 && session.project_id) return `/projects/${session.project_id}`
  return own.length ? `/boards?board=${own[0].id}` : '/boards'
}
