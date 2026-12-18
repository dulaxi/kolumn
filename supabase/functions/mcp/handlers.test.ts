import { assert, assertEquals, assertNotEquals, assertRejects } from "https://deno.land/std@0.224.0/assert/mod.ts"
import { makeCallTool } from "./handlers.ts"

// A small in-memory stand-in for the service-role client: from(table) with
// select / insert / update / delete, eq / is / in / lt filters, order, limit,
// maybeSingle, and rpc. `hooks.beforeUpdate` lets a test change rows between a
// handler's read and its write (a fence miss); `hooks.fail` makes one
// table+op answer with an error.
// deno-lint-ignore no-explicit-any
type Row = Record<string, any>
type Hooks = { beforeUpdate?: (table: string) => void; fail?: string }

function fakeAdmin(tables: Record<string, Row[]>, hooks: Hooks = {}) {
  class Query {
    op = "select"
    returning = false
    single = false
    filters: ((r: Row) => boolean)[] = []
    payload: unknown
    sort: { key: string; asc: boolean } | null = null
    max: number | null = null
    constructor(readonly table: string) {}
    select() {
      if (this.op !== "select") this.returning = true
      return this
    }
    insert(rows: Row | Row[]) {
      this.op = "insert"
      this.payload = rows
      return this
    }
    update(patch: Row) {
      this.op = "update"
      this.payload = patch
      return this
    }
    delete() {
      this.op = "delete"
      return this
    }
    eq(k: string, v: unknown) {
      this.filters.push((r) => r[k] === v)
      return this
    }
    is(k: string, v: unknown) {
      this.filters.push((r) => (r[k] ?? null) === v)
      return this
    }
    in(k: string, vs: unknown[]) {
      this.filters.push((r) => vs.includes(r[k]))
      return this
    }
    lt(k: string, v: string) {
      this.filters.push((r) => r[k] < v)
      return this
    }
    order(key: string, o: { ascending?: boolean } = {}) {
      this.sort = { key, asc: o.ascending !== false }
      return this
    }
    limit(n: number) {
      this.max = n
      return this
    }
    maybeSingle() {
      this.single = true
      return this
    }
    then<A, B>(ok: (v: { data: unknown; error: { message: string } | null }) => A, bad?: (e: unknown) => B) {
      return Promise.resolve().then(() => this.run()).then(ok, bad)
    }
    run(): { data: unknown; error: { message: string } | null } {
      if (hooks.fail === `${this.table}.${this.op}`) return { data: null, error: { message: "boom" } }
      const rows = (tables[this.table] ??= [])
      const match = () => rows.filter((r) => this.filters.every((f) => f(r)))
      let data: Row[] | null = null
      if (this.op === "select") {
        data = match()
        if (this.sort) {
          const { key, asc } = this.sort
          data = [...data].sort((a, b) => (a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0) * (asc ? 1 : -1))
        }
        if (this.max != null) data = data.slice(0, this.max)
      } else if (this.op === "insert") {
        const list = Array.isArray(this.payload) ? this.payload : [this.payload]
        rows.push(...list.map((r) => ({ ...(r as Row) })))
      } else if (this.op === "update") {
        hooks.beforeUpdate?.(this.table)
        const hit = match()
        hit.forEach((r) => Object.assign(r, this.payload))
        data = this.returning ? hit : null
      } else {
        const hit = match()
        tables[this.table] = rows.filter((r) => !hit.includes(r))
      }
      return { data: this.single ? (data?.[0] ?? null) : data, error: null }
    }
  }
  return {
    from: (t: string) => new Query(t),
    rpc: () => Promise.resolve({ data: 1, error: null }),
  }
}

const USER = "11111111-1111-4111-8111-111111111111"
const SESSION = "22222222-2222-4222-8222-222222222222"
const BOARD = "33333333-3333-4333-8333-333333333333"
const CARD = "44444444-4444-4444-8444-444444444444"
const OLD = "2026-12-01T00:00:00.000Z"

function world(opts: { columns?: string[]; checklist?: number; status?: string } = {}) {
  const roles = opts.columns ?? ["todo", "doing", "done"]
  const titles: Record<string, string> = { todo: "To do", doing: "In progress", done: "Done" }
  return {
    agent_sessions: [{
      id: SESSION,
      user_id: USER,
      tool: "claude-code",
      title: "Session",
      status: opts.status ?? "done",
      waiting_for: null,
      needs_you_count: 0,
      updated_at: OLD,
    }],
    boards: [{ id: BOARD, name: "Board", owner_id: USER, agent_session_id: SESSION, archived_at: null }],
    columns: roles.map((r, i) => ({ id: `col-${r}`, board_id: BOARD, title: titles[r], agent_role: r, position: i })),
    cards: [{
      id: CARD,
      board_id: BOARD,
      column_id: roles.includes("doing") ? "col-doing" : `col-${roles[0]}`,
      position: 0,
      title: "Card",
      description: "",
      completed: false,
      agent_note: null,
      agent_needs_you: null,
      checklist: Array.from({ length: opts.checklist ?? 0 }, (_, i) => ({ id: `k${i}`, text: `item ${i}`, done: false })),
      archived: false,
      icon: null,
    }],
    card_activity: [] as Row[],
  }
}

function call(tables: Record<string, Row[]>, hooks?: Hooks) {
  // deno-lint-ignore no-explicit-any
  return makeCallTool(fakeAdmin(tables, hooks) as any, { userId: USER, keyId: "key" })
}

const untouched = (tables: Record<string, Row[]>) => {
  const s = tables.agent_sessions[0]
  assertEquals({ updated_at: s.updated_at, status: s.status }, { updated_at: OLD, status: "done" })
}

// ---------------------------------------------------------------- a failed call writes nothing

Deno.test("update_card into a removed column leaves the session untouched", async () => {
  const t = world({ columns: ["todo", "doing"] })
  const r = await call(t)("update_card", { card_id: CARD, column: "done" })
  assertEquals(r, { text: "The Done column was removed", isError: true })
  untouched(t)
})

Deno.test("update_card past the checklist limit leaves the session untouched", async () => {
  const t = world({ checklist: 50 })
  const r = await call(t)("update_card", { card_id: CARD, add_checklist: ["one more"] })
  assertEquals(r, { text: "checklist: at most 50 items", isError: true })
  untouched(t)
})

Deno.test("update_card that misses its fence (card archived meanwhile) leaves the session untouched", async () => {
  const t = world()
  const r = await call(t, { beforeUpdate: (table) => table === "cards" && (t.cards[0].archived = true) })(
    "update_card",
    { card_id: CARD, title: "Renamed" },
  )
  assertEquals(r, { text: "Not found", isError: true })
  untouched(t)
})

Deno.test("plan_cards with the To do column removed leaves the session untouched", async () => {
  const t = world({ columns: ["doing", "done"] })
  const r = await call(t)("plan_cards", { session_id: SESSION, board_id: BOARD, cards: [{ title: "A" }] })
  assertEquals(r, { text: "The To do column was removed", isError: true })
  untouched(t)
})

Deno.test("plan_cards whose insert fails leaves the session untouched", async () => {
  const t = world()
  await assertRejects(() => call(t, { fail: "cards.insert" })("plan_cards", { session_id: SESSION, board_id: BOARD, cards: [{ title: "A" }] }))
  untouched(t)
})

// ---------------------------------------------------------------- a successful call still touches

Deno.test("a successful update_card touches the session and wakes a done one", async () => {
  const t = world()
  const r = await call(t)("update_card", { card_id: CARD, title: "Renamed" })
  assert(!r.isError)
  assertEquals(t.cards[0].title, "Renamed")
  assertNotEquals(t.agent_sessions[0].updated_at, OLD)
  assertEquals(t.agent_sessions[0].status, "working")
})

Deno.test("an update_card that changes nothing still touches the session", async () => {
  const t = world()
  const r = await call(t)("update_card", { card_id: CARD, column: "doing" })
  assert(!r.isError)
  assertNotEquals(t.agent_sessions[0].updated_at, OLD)
})

Deno.test("a successful plan_cards touches the session", async () => {
  const t = world()
  const r = await call(t)("plan_cards", { session_id: SESSION, board_id: BOARD, cards: [{ title: "A" }] })
  assert(!r.isError)
  assertEquals(t.cards.length, 2)
  assertNotEquals(t.agent_sessions[0].updated_at, OLD)
  assertEquals(t.agent_sessions[0].status, "working")
})

Deno.test("plan_cards gives each checklist item an id", async () => {
  const t = world()
  await call(t)("plan_cards", { session_id: SESSION, board_id: BOARD, cards: [{ title: "A", checklist: ["x", "y"] }] })
  const items = t.cards[1].checklist as { id?: string }[]
  assertEquals(items.length, 2)
  assert(items.every((i) => typeof i.id === "string" && i.id.length === 36))
  assertNotEquals(items[0].id, items[1].id)
})

// ---------------------------------------------------------------- current card, labels, new fields

Deno.test("update_card sets the session's current card", async () => {
  const t = world()
  const OTHER = "55555555-5555-4555-8555-555555555555"
  t.cards.push({ ...t.cards[0], id: OTHER, title: "B" })
  const r = await call(t)("update_card", { card_id: OTHER, note: "x" })
  assert(!r.isError)
  assertEquals((t.agent_sessions[0] as Row).current_card_id, OTHER)
})

Deno.test("update_card with labels stores them and reads them back", async () => {
  const t = world() as Record<string, Row[]>
  const r = await call(t)("update_card", { card_id: CARD, labels: ["Frontend", "src/x"], kind: "bug" })
  assert(!r.isError)
  const body = JSON.parse(r.text)
  assertEquals(body.labels, ["Frontend", "src/x"])
  assertEquals(body.kind, "bug")
  assertEquals(t.cards[0].icon, "Bug")
  assertEquals(t.labels.length, 2)
})

Deno.test("plan_cards lands kind, icon, estimate and labels", async () => {
  const t = world() as Record<string, Row[]>
  const r = await call(t)("plan_cards", {
    session_id: SESSION,
    board_id: BOARD,
    cards: [{ title: "A", kind: "docs", estimate_min: 15, labels: ["Docs"] }],
  })
  assert(!r.isError)
  assertEquals(t.cards[1].agent_kind, "docs")
  assertEquals(t.cards[1].icon, "FileText")
  assertEquals(t.cards[1].agent_estimate_min, 15)
  assertEquals(t.labels.length, 1)
  assertEquals(t.card_labels.length, 1)
})

Deno.test("get_session cards carry labels and the new fields", async () => {
  const t = world() as Record<string, Row[]>
  t.labels = [{ id: "L1", board_id: BOARD, text: "Frontend", color: "blue", archived_at: null }]
  t.card_labels = [{ card_id: CARD, label_id: "L1" }]
  const r = await call(t)("get_session", { session_id: SESSION })
  const card = JSON.parse(r.text).boards[0].columns[1].cards[0]
  assertEquals(card.labels, ["Frontend"])
  assertEquals(card.kind, null)
})

Deno.test("tools/list offers kind with the eight values", async () => {
  const { TOOLS } = await import("./tools.ts")
  // deno-lint-ignore no-explicit-any
  const props = (n: string) => (TOOLS.find((x) => x.name === n)!.inputSchema as any).properties
  assertEquals(props("update_card").kind.enum.length, 8)
  assertEquals(props("plan_cards").cards.items.properties.kind.enum.length, 8)
  assertEquals(props("set_status").status.enum.includes("paused"), true)
})

Deno.test("set_status description says when to use paused and error; reason limit matches the validator", async () => {
  const { TOOLS } = await import("./tools.ts")
  const { LIMITS } = await import("./validate.ts")
  const s = TOOLS.find((x) => x.name === "set_status")!
  assert(s.description.includes("paused") && s.description.includes("resumes_at") && s.description.includes("error"))
  // deno-lint-ignore no-explicit-any
  assertEquals((s.inputSchema as any).properties.reason.maxLength, LIMITS.reason)
})

Deno.test("update_card files items require what the validator requires: path, added and removed", async () => {
  const { TOOLS } = await import("./tools.ts")
  const { validateUpdateCard } = await import("./validate.ts")
  // deno-lint-ignore no-explicit-any
  const files = (TOOLS.find((x) => x.name === "update_card")!.inputSchema as any).properties.files
  assertEquals(files.items.required, ["path", "added", "removed"])
  // The validator does reject an item without counts.
  assertEquals(validateUpdateCard({ card_id: CARD, files: [{ path: "a.js" }] }).ok, false)
})

Deno.test("update_card says commit takes an ISO `at`; get_session names labels and the card fields", async () => {
  const { TOOLS } = await import("./tools.ts")
  const u = TOOLS.find((x) => x.name === "update_card")!
  assert(u.description.includes("commit: { sha, url?, at? }"))
  const g = TOOLS.find((x) => x.name === "get_session")!
  for (const word of ["labels", "kind", "estimate_min", "tests", "files", "links", "outcome", "blocked", "failed"]) {
    assert(g.description.includes(word), `get_session description lacks ${word}`)
  }
})
