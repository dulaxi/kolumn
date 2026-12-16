import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts"
import {
  validateGetSession,
  validateListProjects,
  validatePlanCards,
  validateSetStatus,
  validateStartSession,
  validateUpdateCard,
} from "./validate.ts"

const SID = "11111111-2222-4333-8444-555555555555"
const BID = "66666666-7777-4888-9999-000000000000"
const x = (n: number) => "x".repeat(n)
const fail = (message: string) => ({ ok: false as const, message })

// ---------------------------------------------------------------- start_session

Deno.test("start_session: valid input is trimmed, tool defaults to other", () => {
  assertEquals(validateStartSession({ title: "  Fix bug  ", boards: [{ name: " Main " }] }), {
    ok: true,
    value: { title: "Fix bug", tool: "other", boards: [{ name: "Main" }] },
  })
})

Deno.test("start_session: tool names are normalised, unknown ones become other", () => {
  const v = (tool: unknown) => validateStartSession({ title: "t", tool, boards: [{ name: "b" }] })
  assertEquals(v("Claude Code"), { ok: true, value: { title: "t", tool: "claude-code", boards: [{ name: "b" }] } })
  assertEquals(v("codex"), { ok: true, value: { title: "t", tool: "codex", boards: [{ name: "b" }] } })
  assertEquals(v("cursor"), { ok: true, value: { title: "t", tool: "other", boards: [{ name: "b" }] } })
  assertEquals(v(5), fail("tool: must be a string"))
})

Deno.test("start_session: limits", () => {
  const board = [{ name: "b" }]
  assertEquals(validateStartSession({ title: x(201), boards: board }), fail("title: at most 200 characters"))
  assertEquals(validateStartSession({ title: "   ", boards: board }), fail("title: required"))
  assertEquals(validateStartSession({ boards: board }), fail("title: required"))
  assertEquals(validateStartSession({ title: "t", boards: [] }), fail("boards: at least 1"))
  assertEquals(
    validateStartSession({ title: "t", boards: Array.from({ length: 11 }, () => ({ name: "b" })) }),
    fail("boards: at most 10 per session"),
  )
  assertEquals(validateStartSession({ title: "t", boards: "Main" }), fail("boards: must be a list"))
  assertEquals(
    validateStartSession({ title: "t", boards: [{ name: x(101) }] }),
    fail("boards[0].name: at most 100 characters"),
  )
  assertEquals(validateStartSession({ title: "t", boards: ["Main"] }), fail("boards[0]: must be an object"))
})

Deno.test("start_session: project is { name } or { id }", () => {
  const base = { title: "t", boards: [{ name: "b" }] }
  assertEquals(validateStartSession({ ...base, project: { name: " Website " } }), {
    ok: true,
    value: { title: "t", tool: "other", boards: [{ name: "b" }], project: { name: "Website" } },
  })
  assertEquals(validateStartSession({ ...base, project: { id: SID } }), {
    ok: true,
    value: { title: "t", tool: "other", boards: [{ name: "b" }], project: { id: SID } },
  })
  assertEquals(validateStartSession({ ...base, project: { name: "a", id: SID } }), fail("project: give either name or id"))
  assertEquals(validateStartSession({ ...base, project: {} }), fail("project: give either name or id"))
  assertEquals(validateStartSession({ ...base, project: { name: x(121) } }), fail("project.name: at most 120 characters"))
  assertEquals(validateStartSession({ ...base, project: { id: "nope" } }), fail("project.id: must be an id from Kolumn"))
})

Deno.test("arguments must be an object", () => {
  assertEquals(validateStartSession("hi"), fail("arguments: must be an object"))
  assertEquals(validateListProjects(undefined), { ok: true, value: {} })
})

// ---------------------------------------------------------------- plan_cards

Deno.test("plan_cards: valid input is trimmed and defaulted", () => {
  assertEquals(
    validatePlanCards({
      session_id: SID,
      board_id: BID,
      cards: [{ title: " Write tests ", checklist: [" a ", "b"], assignee: " Codex · agent 2 " }, { title: "Ship" }],
    }),
    {
      ok: true,
      value: {
        session_id: SID,
        board_id: BID,
        cards: [
          { title: "Write tests", description: "", checklist: ["a", "b"], assignee: "Codex · agent 2" },
          { title: "Ship", description: "", checklist: [], assignee: null },
        ],
      },
    },
  )
})

Deno.test("plan_cards: limits and types", () => {
  const base = { session_id: SID, board_id: BID }
  const card = { title: "t" }
  assertEquals(
    validatePlanCards({ ...base, cards: Array.from({ length: 51 }, () => card) }),
    fail("cards: at most 50 per call"),
  )
  assertEquals(
    validatePlanCards({ ...base, cards: Array.from({ length: 500 }, () => card) }),
    fail("cards: at most 50 per call"),
  )
  assertEquals(validatePlanCards({ ...base, cards: [] }), fail("cards: at least 1"))
  assertEquals(validatePlanCards({ ...base, cards: "t" }), fail("cards: must be a list"))
  assertEquals(validatePlanCards({ ...base, cards: [{ title: x(201) }] }), fail("cards[0].title: at most 200 characters"))
  assertEquals(
    validatePlanCards({ ...base, cards: [card, { title: "t", description: x(10001) }] }),
    fail("cards[1].description: at most 10000 characters"),
  )
  assertEquals(
    validatePlanCards({ ...base, cards: [{ title: "t", checklist: "x" }] }),
    fail("cards[0].checklist: must be a list of strings"),
  )
  assertEquals(
    validatePlanCards({ ...base, cards: [{ title: "t", checklist: Array.from({ length: 51 }, () => "a") }] }),
    fail("cards[0].checklist: at most 50 items"),
  )
  assertEquals(
    validatePlanCards({ ...base, cards: [{ title: "t", checklist: [x(201)] }] }),
    fail("cards[0].checklist[0]: at most 200 characters"),
  )
  assertEquals(validatePlanCards({ ...base, cards: [{ title: "t", assignee: 7 }] }), fail("cards[0].assignee: must be a string"))
  assertEquals(validatePlanCards({ board_id: BID, cards: [card] }), fail("session_id: required"))
  assertEquals(validatePlanCards({ session_id: "abc", board_id: BID, cards: [card] }), fail("session_id: must be an id from Kolumn"))
})

// ---------------------------------------------------------------- update_card

Deno.test("update_card: only the fields given come back; empty strings clear", () => {
  assertEquals(validateUpdateCard({ card_id: SID, column: "doing", note: " Editing Hero.jsx " }), {
    ok: true,
    value: { card_id: SID, column: "doing", note: "Editing Hero.jsx" },
  })
  assertEquals(validateUpdateCard({ card_id: SID, needs_you: null, note: "" }), {
    ok: true,
    value: { card_id: SID, needs_you: null, note: null },
  })
  assertEquals(validateUpdateCard({ card_id: SID, needs_you: "  Which API?  " }), {
    ok: true,
    value: { card_id: SID, needs_you: "Which API?" },
  })
})

Deno.test("update_card: checklist takes { text, done } items or strings", () => {
  assertEquals(
    validateUpdateCard({ card_id: SID, checklist: [{ text: " a ", done: true }, "b"], add_checklist: [" c "] }),
    {
      ok: true,
      value: { card_id: SID, checklist: [{ text: "a", done: true }, { text: "b", done: false }], add_checklist: ["c"] },
    },
  )
})

Deno.test("update_card: limits and types", () => {
  assertEquals(validateUpdateCard({ card_id: SID, note: x(281) }), fail("note: at most 280 characters"))
  assertEquals(validateUpdateCard({ card_id: SID, note: x(50_000) }), fail("note: at most 280 characters"))
  assertEquals(validateUpdateCard({ card_id: SID, needs_you: x(1001) }), fail("needs_you: at most 1000 characters"))
  assertEquals(validateUpdateCard({ card_id: SID, title: x(201) }), fail("title: at most 200 characters"))
  assertEquals(validateUpdateCard({ card_id: SID, title: "  " }), fail("title: required"))
  assertEquals(validateUpdateCard({ card_id: SID, description: x(10001) }), fail("description: at most 10000 characters"))
  assertEquals(validateUpdateCard({ card_id: SID, column: "review" }), fail("column: must be todo, doing or done"))
  assertEquals(validateUpdateCard({ card_id: SID, add_checklist: "x" }), fail("add_checklist: must be a list of strings"))
  assertEquals(
    validateUpdateCard({ card_id: SID, add_checklist: Array.from({ length: 51 }, () => "a") }),
    fail("add_checklist: at most 50 items"),
  )
  assertEquals(validateUpdateCard({ card_id: SID, checklist: "x" }), fail("checklist: must be a list of strings or { text, done } items"))
  assertEquals(validateUpdateCard({ card_id: SID, checklist: [{ done: true }] }), fail("checklist[0].text: required"))
  assertEquals(validateUpdateCard({ card_id: SID, checklist: [x(201)] }), fail("checklist[0]: at most 200 characters"))
  assertEquals(
    validateUpdateCard({ card_id: SID, checklist: Array.from({ length: 51 }, () => "a") }),
    fail("checklist: at most 50 items"),
  )
  assertEquals(validateUpdateCard({ card_id: SID, note: 4 }), fail("note: must be a string or null"))
  assertEquals(validateUpdateCard({ column: "done" }), fail("card_id: required"))
})

// ---------------------------------------------------------------- set_status / get_session

Deno.test("set_status: waiting needs a question", () => {
  assertEquals(validateSetStatus({ session_id: SID, status: "waiting" }), fail("question: required when status is waiting"))
  assertEquals(validateSetStatus({ session_id: SID, status: "waiting", question: "  " }), fail("question: required when status is waiting"))
  assertEquals(validateSetStatus({ session_id: SID, status: "waiting", question: " Stripe or PayPal? " }), {
    ok: true,
    value: { session_id: SID, status: "waiting", question: "Stripe or PayPal?" },
  })
})

Deno.test("set_status: limits and types", () => {
  assertEquals(
    validateSetStatus({ session_id: SID, status: "waiting", question: x(1001) }),
    fail("question: at most 1000 characters"),
  )
  assertEquals(validateSetStatus({ session_id: SID, status: "working", now_doing: x(281) }), fail("now_doing: at most 280 characters"))
  assertEquals(validateSetStatus({ session_id: SID, status: "paused" }), fail("status: must be working, waiting or done"))
  assertEquals(validateSetStatus({ session_id: SID, status: "working", now_doing: " Editing " }), {
    ok: true,
    value: { session_id: SID, status: "working", now_doing: "Editing" },
  })
})

Deno.test("get_session: needs a session id", () => {
  assertEquals(validateGetSession({}), fail("session_id: required"))
  assertEquals(validateGetSession({ session_id: SID }), { ok: true, value: { session_id: SID } })
})
