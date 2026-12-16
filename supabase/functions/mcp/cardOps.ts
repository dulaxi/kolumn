// Pure decisions for the tools: what update_card writes to a card (and which
// card_activity rows it logs), what a session row becomes when touched or
// given a status, and how a card reads back to the agent.

import { type ChecklistItem, LIMITS, type Role, type SetStatusArgs, type UpdateCardArgs } from "./validate.ts"

export type ColumnRow = { id: string; title: string; agent_role: string | null }
export type StoredItem = { id?: string; text: string; done: boolean }
export type CardRow = {
  id: string
  column_id: string
  title: string
  description: string | null
  completed: boolean | null
  agent_note: string | null
  agent_needs_you: string | null
  checklist: StoredItem[] | null
}
export type Activity = { action: string; detail: string | null; meta?: Record<string, unknown> }
export type CardUpdate = { error: string } | { patch: Record<string, unknown>; activity: Activity[] }

// A session board's three columns, in order, with their default titles.
export const ROLE_COLUMNS = [
  { role: "todo", title: "To do" },
  { role: "doing", title: "In progress" },
  { role: "done", title: "Done" },
] as const

const defaultTitle = (role: Role) => ROLE_COLUMNS.find((c) => c.role === role)!.title
export const removedColumn = (role: Role) => `The ${defaultTitle(role)} column was removed`

export function roleColumn(columns: ColumnRow[], role: Role): ColumnRow | undefined {
  return columns.find((c) => c.agent_role === role)
}

function roleOf(columns: ColumnRow[], columnId: string): Role | null {
  return (columns.find((c) => c.id === columnId)?.agent_role as Role | undefined) ?? null
}

// A replacement checklist keeps each item's id from the stored item with the
// same text (first unused match), so the app's checklist keeps its rows.
// A new item gets a fresh id, as the app's items carry one (stable React keys).
export const newItemId = () => crypto.randomUUID()

function mergeChecklist(
  prev: StoredItem[],
  next: ChecklistItem[],
  makeId: () => string,
): { items: StoredItem[]; activity: Activity[] } {
  const unused = [...prev]
  const activity: Activity[] = []
  const items = next.map((n) => {
    const at = unused.findIndex((p) => p.text === n.text)
    const old = at >= 0 ? unused.splice(at, 1)[0] : undefined
    if (!old) {
      activity.push({ action: "checklist_added", detail: n.text })
      if (n.done) activity.push({ action: "checklist_completed", detail: n.text })
      return { id: makeId(), text: n.text, done: n.done }
    }
    if (n.done && !old.done) activity.push({ action: "checklist_completed", detail: n.text })
    return { ...old, text: n.text, done: n.done }
  })
  return { items, activity }
}

export function planCardUpdate(
  card: CardRow,
  columns: ColumnRow[],
  args: Omit<UpdateCardArgs, "card_id">,
  makeId: () => string = newItemId,
): CardUpdate {
  const patch: Record<string, unknown> = {}
  const activity: Activity[] = []

  // Column. A move sets completed from the role and clears the note unless the
  // card lands in doing; it never touches agent_needs_you.
  let role = roleOf(columns, card.column_id)
  let moved = false
  if (args.column) {
    const target = roleColumn(columns, args.column)
    if (!target) return { error: removedColumn(args.column) }
    if (target.id !== card.column_id) {
      moved = true
      role = args.column
      patch.column_id = target.id
      patch.completed = args.column === "done"
      activity.push({
        action: "moved",
        detail: target.title,
        meta: { from_column_id: card.column_id, to_column_id: target.id },
      })
    }
  }

  // Note: the card's "now doing" line, kept only while it is in doing.
  if (role === "doing") {
    if (args.note !== undefined) patch.agent_note = args.note
  } else if (moved || args.note !== undefined) {
    patch.agent_note = null
  }

  if (args.needs_you !== undefined) patch.agent_needs_you = args.needs_you

  // Checklist: a replacement first, then appended items.
  if (args.checklist !== undefined || args.add_checklist !== undefined) {
    const prev = card.checklist ?? []
    let items: StoredItem[] = prev
    if (args.checklist !== undefined) {
      const merged = mergeChecklist(prev, args.checklist, makeId)
      items = merged.items
      activity.push(...merged.activity)
    }
    for (const t of args.add_checklist ?? []) {
      items = [...items, { id: makeId(), text: t, done: false }]
      activity.push({ action: "checklist_added", detail: t })
    }
    if (items.length > LIMITS.checklistItems) return { error: `checklist: at most ${LIMITS.checklistItems} items` }
    patch.checklist = items
  }

  if (args.title !== undefined && args.title !== card.title) {
    patch.title = args.title
    activity.push({ action: "renamed", detail: `${card.title} → ${args.title}` })
  }
  if (args.description !== undefined && args.description !== (card.description ?? "")) {
    patch.description = args.description
    activity.push({ action: "description_edited", detail: null })
  }

  return { patch, activity }
}

// How a card reads back to the agent.
export function cardView(card: CardRow & { title: string }, columns: ColumnRow[]) {
  return {
    id: card.id,
    title: card.title,
    column: roleOf(columns, card.column_id),
    note: card.agent_note ?? null,
    needs_you: card.agent_needs_you ?? null,
    checklist: (card.checklist ?? []).map((i) => ({ text: i.text, done: i.done === true })),
  }
}

// ------------------------------------------------------------ sessions

// Any call naming a session (or its board/card) bumps updated_at. A write also
// marks a done or stopped session alive again; a read (get_session) never
// changes status.
export function touchPatch(
  session: { status: string },
  now: string,
  opts: { read?: boolean } = {},
): Record<string, unknown> {
  return !opts.read && (session.status === "done" || session.status === "stopped")
    ? { updated_at: now, status: "working", ended_at: null }
    : { updated_at: now }
}

// "waiting" is not stored: it is a session question (waiting_for) on a
// working session.
export function statusPatch(args: Omit<SetStatusArgs, "session_id">, now: string): Record<string, unknown> {
  const patch: Record<string, unknown> = args.status === "done"
    ? { status: "done", waiting_for: null, ended_at: now, updated_at: now }
    : { status: "working", waiting_for: args.status === "waiting" ? args.question : null, ended_at: null, updated_at: now }
  if (args.now_doing !== undefined) patch.now_doing = args.now_doing
  return patch
}

export function isWaiting(session: { needs_you_count: number | null; waiting_for: string | null }): boolean {
  return (session.needs_you_count ?? 0) > 0 || session.waiting_for != null
}

const TOOL_LABEL: Record<string, string> = {
  "claude-code": "Claude Code",
  codex: "Codex",
  chatgpt: "ChatGPT",
}
export const toolLabel = (tool: string) => TOOL_LABEL[tool] ?? "Agent"
