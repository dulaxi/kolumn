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
  labels: 4,
  label: 64,
  files: 100,
  path: 300,
  failingNames: 20,
  outcome: 1000,
  blocked: 280,
  failed: 1000,
  reason: 280,
  estimateMax: 10080,
} as const

const URL_MAX = 500
const RESUME_MAX_MS = 7 * 24 * 60 * 60 * 1000
export const KINDS = ["code", "bug", "design", "tests", "docs", "research", "config", "deploy"] as const

export type Result<T> = { ok: true; value: T } | { ok: false; message: string }
export type Role = "todo" | "doing" | "done"
export type Tool = "claude-code" | "codex" | "chatgpt" | "other"
export type ChecklistItem = { text: string; done: boolean }
export type Kind = (typeof KINDS)[number]
export type Tests = { passed: number; failed: number; failing: string[] }
export type FileChange = { path: string; added: number; removed: number }
export type Links = {
  pr?: { number: number; url?: string; state?: "open" | "merged" | "closed" }
  commit?: { sha: string; url?: string; at?: string }
}

export type StartSessionArgs = {
  title: string
  tool: Tool
  project?: { name: string } | { id: string }
  boards: { name: string }[]
}
export type PlanCardsArgs = {
  session_id: string
  board_id: string
  cards: {
    title: string
    description: string
    checklist: string[]
    assignee: string | null
    kind?: Kind
    labels?: string[]
    estimate_min?: number
  }[]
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
  kind?: Kind
  labels?: string[]
  estimate_min?: number | null
  tests?: Tests | null
  files?: FileChange[] | null
  links?: Links | null
  outcome?: string | null
  blocked?: string | null
  failed?: string | null
  needs_you_kind?: "question" | "review"
}
export type SetStatusArgs = {
  session_id: string
  status: "working" | "waiting" | "done" | "paused" | "error"
  resumes_at?: string
  reason?: string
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

function kind(v: unknown, field: string): Kind {
  if (typeof v !== "string" || !(KINDS as readonly string[]).includes(v)) bad(`${field}: must be one of ${KINDS.join(", ")}`)
  return v as Kind
}

function labels(v: unknown, field: string): string[] {
  if (!Array.isArray(v) || v.some((s) => typeof s !== "string")) bad(`${field}: must be a list of strings`)
  const a = v as string[]
  if (a.length > LIMITS.labels) bad(`${field}: at most ${LIMITS.labels} labels`)
  return a.map((s, i) => text(s, `${field}[${i}]`, LIMITS.label))
}

function count(v: unknown, field: string): number {
  if (typeof v !== "number" || !Number.isInteger(v) || v < 0) bad(`${field}: must be a whole number, 0 or more`)
  return v as number
}

function estimate(v: unknown, field: string): number {
  if (typeof v !== "number" || !Number.isInteger(v) || v < 1 || v > LIMITS.estimateMax) {
    bad(`${field}: must be a whole number of minutes, 1 to ${LIMITS.estimateMax}`)
  }
  return v as number
}

function tests(v: unknown): Tests {
  if (!isObj(v)) bad("tests: must be an object { passed, failed, failing } or null")
  const o = v as Obj
  const failing = o.failing === undefined || o.failing === null ? [] : o.failing
  if (!Array.isArray(failing) || failing.some((s) => typeof s !== "string")) bad("tests.failing: must be a list of strings")
  if ((failing as string[]).length > LIMITS.failingNames) bad(`tests.failing: at most ${LIMITS.failingNames} names`)
  return {
    passed: count(o.passed, "tests.passed"),
    failed: count(o.failed, "tests.failed"),
    failing: (failing as string[]).map((s, i) => text(s, `tests.failing[${i}]`, LIMITS.checklistText)),
  }
}

function files(v: unknown): FileChange[] {
  if (!Array.isArray(v)) bad("files: must be a list of { path, added, removed } or null")
  const a = v as unknown[]
  if (a.length > LIMITS.files) bad(`files: at most ${LIMITS.files} files`)
  return a.map((f, i) => {
    if (!isObj(f)) bad(`files[${i}]: must be an object`)
    const o = f as Obj
    return {
      path: text(o.path, `files[${i}].path`, LIMITS.path),
      added: count(o.added, `files[${i}].added`),
      removed: count(o.removed, `files[${i}].removed`),
    }
  })
}

function links(v: unknown): Links {
  if (!isObj(v)) bad("links: must be an object { pr, commit } or null")
  const o = v as Obj
  const out: Links = {}
  if (o.pr !== undefined && o.pr !== null) {
    if (!isObj(o.pr)) bad("links.pr: must be an object")
    const p = o.pr as Obj
    if (typeof p.number !== "number" || !Number.isInteger(p.number) || p.number < 1) {
      bad("links.pr.number: must be a positive whole number")
    }
    const pr: NonNullable<Links["pr"]> = { number: p.number as number }
    if (p.url !== undefined && p.url !== null) pr.url = text(p.url, "links.pr.url", URL_MAX)
    if (p.state !== undefined && p.state !== null) {
      if (p.state !== "open" && p.state !== "merged" && p.state !== "closed") {
        bad("links.pr.state: must be open, merged or closed")
      }
      pr.state = p.state as "open" | "merged" | "closed"
    }
    out.pr = pr
  }
  if (o.commit !== undefined && o.commit !== null) {
    if (!isObj(o.commit)) bad("links.commit: must be an object")
    const c = o.commit as Obj
    const commit: NonNullable<Links["commit"]> = { sha: text(c.sha, "links.commit.sha", 64) }
    if (c.url !== undefined && c.url !== null) commit.url = text(c.url, "links.commit.url", URL_MAX)
    // The app shows the commit's time, so only a readable date is kept, as ISO.
    if (c.at !== undefined && c.at !== null) {
      const t = Date.parse(text(c.at, "links.commit.at", 64))
      if (Number.isNaN(t)) bad("links.commit.at: must be an ISO date and time")
      commit.at = new Date(t).toISOString()
    }
    out.commit = commit
  }
  return out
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
      const card: PlanCardsArgs["cards"][number] = {
        title: text(o.title, `${f}.title`, LIMITS.title),
        description: optText(o.description, `${f}.description`, LIMITS.description),
        checklist: o.checklist === undefined || o.checklist === null ? [] : strings(o.checklist, `${f}.checklist`),
        assignee: assignee || null,
      }
      if (o.kind !== undefined && o.kind !== null) card.kind = kind(o.kind, `${f}.kind`)
      if (o.labels !== undefined && o.labels !== null) card.labels = labels(o.labels, `${f}.labels`)
      if (o.estimate_min !== undefined && o.estimate_min !== null) card.estimate_min = estimate(o.estimate_min, `${f}.estimate_min`)
      return card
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
    if (a.kind !== undefined) value.kind = kind(a.kind, "kind")
    if (a.labels !== undefined) value.labels = labels(a.labels, "labels")
    if (a.estimate_min !== undefined) value.estimate_min = a.estimate_min === null ? null : estimate(a.estimate_min, "estimate_min")
    if (a.tests !== undefined) value.tests = a.tests === null ? null : tests(a.tests)
    if (a.files !== undefined) value.files = a.files === null ? null : files(a.files)
    if (a.links !== undefined) value.links = a.links === null ? null : links(a.links)
    if (a.outcome !== undefined) value.outcome = clearable(a.outcome, "outcome", LIMITS.outcome)
    if (a.blocked !== undefined) value.blocked = clearable(a.blocked, "blocked", LIMITS.blocked)
    if (a.failed !== undefined) value.failed = clearable(a.failed, "failed", LIMITS.failed)
    if (a.needs_you_kind !== undefined) {
      if (a.needs_you_kind !== "question" && a.needs_you_kind !== "review") bad("needs_you_kind: must be question or review")
      value.needs_you_kind = a.needs_you_kind as "question" | "review"
    }
    return value
  })

export const validateSetStatus = (args: unknown, now: number = Date.now()): Result<SetStatusArgs> =>
  run(() => {
    const a = argsObject(args)
    const session_id = id(a.session_id, "session_id")
    if (!["working", "waiting", "done", "paused", "error"].includes(a.status as string)) {
      bad("status: must be working, waiting, done, paused or error")
    }
    const value: SetStatusArgs = { session_id, status: a.status as SetStatusArgs["status"] }
    if (a.now_doing !== undefined) value.now_doing = clearable(a.now_doing, "now_doing", LIMITS.note)
    if (value.status === "waiting") {
      const q = a.question === undefined || a.question === null ? null : clearable(a.question, "question", LIMITS.needsYou)
      if (!q) bad("question: required when status is waiting")
      value.question = q as string
    }
    if (value.status === "paused" && a.resumes_at !== undefined && a.resumes_at !== null) {
      const r = text(a.resumes_at, "resumes_at", 64)
      const t = Date.parse(r)
      if (Number.isNaN(t)) bad("resumes_at: must be an ISO date and time")
      if (t - now > RESUME_MAX_MS) bad("resumes_at: at most 7 days from now")
      value.resumes_at = new Date(t).toISOString()
    }
    if (value.status === "error") value.reason = text(a.reason, "reason", LIMITS.reason)
    else if (a.reason !== undefined && a.reason !== null) {
      const r = optText(a.reason, "reason", LIMITS.reason)
      if (r) value.reason = r
    }
    return value
  })

export const validateGetSession = (args: unknown): Result<GetSessionArgs> =>
  run(() => ({ session_id: id(argsObject(args).session_id, "session_id") }))
