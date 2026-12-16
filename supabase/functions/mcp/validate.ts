// Argument checks per tool. Pure. Every message names the field and the limit
// so the agent can correct itself; nothing is written when a check fails.

export const LIMITS = {
  title: 200,
  boardName: 100,
  projectName: 120,
  description: 10000,
  note: 280,
  needsYou: 1000,
  checklistItems: 50,
  checklistText: 200,
  assignee: 100,
  cardsPerCall: 50,
  boards: 10,
} as const

export type Result<T> = { ok: true; value: T } | { ok: false; message: string }
export type Role = "todo" | "doing" | "done"
export type Tool = "claude-code" | "codex" | "chatgpt" | "other"
export type ChecklistItem = { text: string; done: boolean }

export type StartSessionArgs = {
  title: string
  tool: Tool
  project?: { name: string } | { id: string }
  boards: { name: string }[]
}
export type PlanCardsArgs = {
  session_id: string
  board_id: string
  cards: { title: string; description: string; checklist: string[]; assignee: string | null }[]
}
export type UpdateCardArgs = {
  card_id: string
  column?: Role
  note?: string | null
  needs_you?: string | null
  checklist?: ChecklistItem[]
  add_checklist?: string[]
  title?: string
  description?: string
}
export type SetStatusArgs = {
  session_id: string
  status: "working" | "waiting" | "done"
  now_doing?: string | null
  question?: string
}
export type GetSessionArgs = { session_id: string }

// A thrown Invalid carries the message out of nested readers.
class Invalid extends Error {}
const bad = (message: string): never => {
  throw new Invalid(message)
}

function run<T>(fn: () => T): Result<T> {
  try {
    return { ok: true, value: fn() }
  } catch (e) {
    if (e instanceof Invalid) return { ok: false, message: e.message }
    throw e
  }
}

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v)

function argsObject(args: unknown): Obj {
  if (args === undefined || args === null) return {}
  if (!isObj(args)) bad("arguments: must be an object")
  return args as Obj
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function id(v: unknown, field: string): string {
  if (v === undefined || v === null || v === "") bad(`${field}: required`)
  if (typeof v !== "string" || !UUID_RE.test(v.trim())) bad(`${field}: must be an id from Kolumn`)
  return (v as string).trim().toLowerCase()
}

// Required, non-empty after trimming.
function text(v: unknown, field: string, max: number): string {
  if (v === undefined || v === null) bad(`${field}: required`)
  if (typeof v !== "string") bad(`${field}: must be a string`)
  const t = (v as string).trim()
  if (!t) bad(`${field}: required`)
  if (t.length > max) bad(`${field}: at most ${max} characters`)
  return t
}

// Optional; may be empty.
function optText(v: unknown, field: string, max: number): string {
  if (v === undefined || v === null) return ""
  if (typeof v !== "string") bad(`${field}: must be a string`)
  const t = (v as string).trim()
  if (t.length > max) bad(`${field}: at most ${max} characters`)
  return t
}

// Optional and clearable: null or "" clears.
function clearable(v: unknown, field: string, max: number): string | null {
  if (v === null) return null
  if (typeof v !== "string") bad(`${field}: must be a string or null`)
  const t = (v as string).trim()
  if (t.length > max) bad(`${field}: at most ${max} characters`)
  return t || null
}

function list(v: unknown, field: string, min: number, max: number, unit: string): unknown[] {
  if (!Array.isArray(v)) bad(`${field}: must be a list`)
  const a = v as unknown[]
  if (a.length < min) bad(`${field}: at least ${min}`)
  if (a.length > max) bad(`${field}: at most ${max} ${unit}`)
  return a
}

function strings(v: unknown, field: string): string[] {
  if (!Array.isArray(v) || v.some((s) => typeof s !== "string")) bad(`${field}: must be a list of strings`)
  const a = v as string[]
  if (a.length > LIMITS.checklistItems) bad(`${field}: at most ${LIMITS.checklistItems} items`)
  return a.map((s, i) => text(s, `${field}[${i}]`, LIMITS.checklistText))
}

const TOOL_ALIASES: Record<string, Tool> = {
  "claude-code": "claude-code",
  "claude": "claude-code",
  "codex": "codex",
  "chatgpt": "chatgpt",
  "other": "other",
}

function tool(v: unknown): Tool {
  if (v === undefined || v === null) return "other"
  if (typeof v !== "string") bad("tool: must be a string")
  const key = (v as string).trim().toLowerCase().replace(/[\s_]+/g, "-")
  return TOOL_ALIASES[key] ?? "other"
}

// ------------------------------------------------------------ per tool

export const validateStartSession = (args: unknown): Result<StartSessionArgs> =>
  run(() => {
    const a = argsObject(args)
    const title = text(a.title, "title", LIMITS.title)
    const value: StartSessionArgs = { title, tool: tool(a.tool), boards: [] }

    if (a.project !== undefined && a.project !== null) {
      if (!isObj(a.project)) bad("project: must be an object")
      const p = a.project as Obj
      const hasName = p.name !== undefined && p.name !== null
      const hasId = p.id !== undefined && p.id !== null
      if (hasName === hasId) bad("project: give either name or id")
      value.project = hasName
        ? { name: text(p.name, "project.name", LIMITS.projectName) }
        : { id: id(p.id, "project.id") }
    }

    value.boards = list(a.boards, "boards", 1, LIMITS.boards, "per session").map((b, i) => {
      if (!isObj(b)) bad(`boards[${i}]: must be an object`)
      return { name: text((b as Obj).name, `boards[${i}].name`, LIMITS.boardName) }
    })
    return value
  })

export const validateListProjects = (args: unknown): Result<Record<string, never>> =>
  run(() => {
    argsObject(args)
    return {}
  })

export const validatePlanCards = (args: unknown): Result<PlanCardsArgs> =>
  run(() => {
    const a = argsObject(args)
    const session_id = id(a.session_id, "session_id")
    const board_id = id(a.board_id, "board_id")
    const cards = list(a.cards, "cards", 1, LIMITS.cardsPerCall, "per call").map((c, i) => {
      const f = `cards[${i}]`
      if (!isObj(c)) bad(`${f}: must be an object`)
      const o = c as Obj
      const assignee = optText(o.assignee, `${f}.assignee`, LIMITS.assignee)
      return {
        title: text(o.title, `${f}.title`, LIMITS.title),
        description: optText(o.description, `${f}.description`, LIMITS.description),
        checklist: o.checklist === undefined || o.checklist === null ? [] : strings(o.checklist, `${f}.checklist`),
        assignee: assignee || null,
      }
    })
    return { session_id, board_id, cards }
  })

function checklistItems(v: unknown): ChecklistItem[] {
  const field = "checklist"
  if (!Array.isArray(v)) bad(`${field}: must be a list of strings or { text, done } items`)
  const a = v as unknown[]
  if (a.length > LIMITS.checklistItems) bad(`${field}: at most ${LIMITS.checklistItems} items`)
  return a.map((item, i) => {
    if (typeof item === "string") return { text: text(item, `${field}[${i}]`, LIMITS.checklistText), done: false }
    if (!isObj(item)) bad(`${field}: must be a list of strings or { text, done } items`)
    const o = item as Obj
    if (o.done !== undefined && typeof o.done !== "boolean") bad(`${field}[${i}].done: must be true or false`)
    return { text: text(o.text, `${field}[${i}].text`, LIMITS.checklistText), done: o.done === true }
  })
}

export const validateUpdateCard = (args: unknown): Result<UpdateCardArgs> =>
  run(() => {
    const a = argsObject(args)
    const value: UpdateCardArgs = { card_id: id(a.card_id, "card_id") }
    if (a.column !== undefined) {
      if (a.column !== "todo" && a.column !== "doing" && a.column !== "done") bad("column: must be todo, doing or done")
      value.column = a.column as Role
    }
    if (a.note !== undefined) value.note = clearable(a.note, "note", LIMITS.note)
    if (a.needs_you !== undefined) value.needs_you = clearable(a.needs_you, "needs_you", LIMITS.needsYou)
    if (a.checklist !== undefined) value.checklist = checklistItems(a.checklist)
    if (a.add_checklist !== undefined) value.add_checklist = strings(a.add_checklist, "add_checklist")
    if (a.title !== undefined) value.title = text(a.title, "title", LIMITS.title)
    if (a.description !== undefined) value.description = optText(a.description, "description", LIMITS.description)
    return value
  })

export const validateSetStatus = (args: unknown): Result<SetStatusArgs> =>
  run(() => {
    const a = argsObject(args)
    const session_id = id(a.session_id, "session_id")
    if (a.status !== "working" && a.status !== "waiting" && a.status !== "done") {
      bad("status: must be working, waiting or done")
    }
    const value: SetStatusArgs = { session_id, status: a.status as SetStatusArgs["status"] }
    if (a.now_doing !== undefined) value.now_doing = clearable(a.now_doing, "now_doing", LIMITS.note)
    if (value.status === "waiting") {
      const q = a.question === undefined || a.question === null ? null : clearable(a.question, "question", LIMITS.needsYou)
      if (!q) bad("question: required when status is waiting")
      value.question = q as string
    }
    return value
  })

export const validateGetSession = (args: unknown): Result<GetSessionArgs> =>
  run(() => ({ session_id: id(argsObject(args).session_id, "session_id") }))
