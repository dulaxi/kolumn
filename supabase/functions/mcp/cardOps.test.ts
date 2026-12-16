import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts"
import { cardView, isWaiting, planCardUpdate, statusPatch, toolLabel, touchPatch } from "./cardOps.ts"

// The Done column was renamed to "Shipped" in Kolumn; the role still finds it.
const COLUMNS = [
  { id: "col-todo", title: "To do", agent_role: "todo" },
  { id: "col-doing", title: "In progress", agent_role: "doing" },
  { id: "col-done", title: "Shipped", agent_role: "done" },
]

const card = (over: Record<string, unknown> = {}) => ({
  id: "c1",
  board_id: "b1",
  column_id: "col-doing",
  title: "Write tests",
  description: "",
  completed: false,
  agent_note: "Editing Hero.jsx",
  agent_needs_you: null,
  checklist: [{ id: "k1", text: "a", done: false }],
  ...over,
})

// ---------------------------------------------------------------- moves

Deno.test("move to done: done column, completed, note cleared, moved with the current title", () => {
  assertEquals(planCardUpdate(card(), COLUMNS, { column: "done" }), {
    patch: { column_id: "col-done", completed: true, agent_note: null },
    activity: [{ action: "moved", detail: "Shipped", meta: { from_column_id: "col-doing", to_column_id: "col-done" } }],
  })
})

Deno.test("move from done back to todo: not completed, note cleared", () => {
  const r = planCardUpdate(card({ column_id: "col-done", completed: true, agent_note: null }), COLUMNS, { column: "todo" })
  assertEquals(r, {
    patch: { column_id: "col-todo", completed: false, agent_note: null },
    activity: [{ action: "moved", detail: "To do", meta: { from_column_id: "col-done", to_column_id: "col-todo" } }],
  })
})

Deno.test("move into doing with a note sets the note", () => {
  const r = planCardUpdate(card({ column_id: "col-todo", agent_note: null }), COLUMNS, { column: "doing", note: "Starting" })
  assertEquals(r, {
    patch: { column_id: "col-doing", completed: false, agent_note: "Starting" },
    activity: [{ action: "moved", detail: "In progress", meta: { from_column_id: "col-todo", to_column_id: "col-doing" } }],
  })
})

Deno.test("naming the column the card is already in is not a move", () => {
  assertEquals(planCardUpdate(card(), COLUMNS, { column: "doing" }), { patch: {}, activity: [] })
})

Deno.test("a removed role column answers with its default title", () => {
  const noDone = COLUMNS.filter((c) => c.agent_role !== "done")
  assertEquals(planCardUpdate(card(), noDone, { column: "done" }), { error: "The Done column was removed" })
  const noTodo = COLUMNS.filter((c) => c.agent_role !== "todo")
  assertEquals(planCardUpdate(card(), noTodo, { column: "todo" }), { error: "The To do column was removed" })
  const noDoing = COLUMNS.filter((c) => c.agent_role !== "doing")
  assertEquals(planCardUpdate(card({ column_id: "col-todo" }), noDoing, { column: "doing" }), {
    error: "The In progress column was removed",
  })
})

// ---------------------------------------------------------------- note

Deno.test("note while the card stays in doing is set", () => {
  assertEquals(planCardUpdate(card(), COLUMNS, { note: "Running tests" }), {
    patch: { agent_note: "Running tests" },
    activity: [],
  })
  assertEquals(planCardUpdate(card(), COLUMNS, { note: null }), { patch: { agent_note: null }, activity: [] })
})

Deno.test("note with a move to done is dropped", () => {
  const r = planCardUpdate(card(), COLUMNS, { column: "done", note: "Finished" })
  assertEquals("error" in r ? null : r.patch.agent_note, null)
})

Deno.test("note on a card outside doing is not kept", () => {
  assertEquals(planCardUpdate(card({ column_id: "col-todo", agent_note: null }), COLUMNS, { note: "x" }), {
    patch: { agent_note: null },
    activity: [],
  })
})

// ---------------------------------------------------------------- needs_you

Deno.test("needs_you sets the flag and leaves the column alone", () => {
  assertEquals(planCardUpdate(card(), COLUMNS, { needs_you: "Which API?" }), {
    patch: { agent_needs_you: "Which API?" },
    activity: [],
  })
})

Deno.test("needs_you: null clears the flag", () => {
  assertEquals(planCardUpdate(card({ agent_needs_you: "Which API?" }), COLUMNS, { needs_you: null }), {
    patch: { agent_needs_you: null },
    activity: [],
  })
})

Deno.test("a move never touches needs_you", () => {
  const r = planCardUpdate(card({ agent_needs_you: "Check this" }), COLUMNS, { column: "done" })
  assertEquals("error" in r ? true : "agent_needs_you" in r.patch, false)
})

// ---------------------------------------------------------------- checklist

const newId = () => "new-1"

Deno.test("add_checklist appends open items with fresh ids, one checklist_added each", () => {
  assertEquals(planCardUpdate(card(), COLUMNS, { add_checklist: ["b"] }, newId), {
    patch: { checklist: [{ id: "k1", text: "a", done: false }, { id: "new-1", text: "b", done: false }] },
    activity: [{ action: "checklist_added", detail: "b" }],
  })
})

Deno.test("checklist with an item newly done logs checklist_completed and keeps its id", () => {
  assertEquals(planCardUpdate(card(), COLUMNS, { checklist: [{ text: "a", done: true }] }), {
    patch: { checklist: [{ id: "k1", text: "a", done: true }] },
    activity: [{ action: "checklist_completed", detail: "a" }],
  })
})

Deno.test("checklist with a new done item logs added then completed", () => {
  const r = planCardUpdate(card(), COLUMNS, { checklist: [{ text: "a", done: false }, { text: "z", done: true }] }, newId)
  assertEquals(r, {
    patch: { checklist: [{ id: "k1", text: "a", done: false }, { id: "new-1", text: "z", done: true }] },
    activity: [
      { action: "checklist_added", detail: "z" },
      { action: "checklist_completed", detail: "z" },
    ],
  })
})

Deno.test("a new checklist item gets a uuid by default", () => {
  const r = planCardUpdate(card(), COLUMNS, { add_checklist: ["b"] })
  const id = "error" in r ? null : (r.patch.checklist as { id?: string }[])[1].id
  assertEquals(typeof id === "string" && /^[0-9a-f-]{36}$/.test(id), true)
})

Deno.test("a checklist may not grow past 50 items", () => {
  const full = Array.from({ length: 50 }, (_, i) => ({ text: `i${i}`, done: false }))
  assertEquals(planCardUpdate(card({ checklist: full }), COLUMNS, { add_checklist: ["one more"] }), {
    error: "checklist: at most 50 items",
  })
})

// ---------------------------------------------------------------- title / description

Deno.test("title and description changes are written and logged", () => {
  assertEquals(planCardUpdate(card(), COLUMNS, { title: "Write more tests", description: "All of them" }), {
    patch: { title: "Write more tests", description: "All of them" },
    activity: [
      { action: "renamed", detail: "Write tests → Write more tests" },
      { action: "description_edited", detail: null },
    ],
  })
  assertEquals(planCardUpdate(card(), COLUMNS, { title: "Write tests", description: "" }), { patch: {}, activity: [] })
})

// ---------------------------------------------------------------- card view

Deno.test("cardView reports the role, note, flag and a plain checklist", () => {
  assertEquals(cardView(card({ agent_needs_you: "Which API?" }), COLUMNS), {
    id: "c1",
    title: "Write tests",
    column: "doing",
    note: "Editing Hero.jsx",
    needs_you: "Which API?",
    checklist: [{ text: "a", done: false }],
  })
  assertEquals(cardView(card({ column_id: "col-mine", checklist: null }), COLUMNS).column, null)
})

// ---------------------------------------------------------------- sessions

const NOW = "2026-12-15T10:00:00.000Z"

Deno.test("touchPatch: a live session only gets updated_at", () => {
  assertEquals(touchPatch({ status: "working" }, NOW), { updated_at: NOW })
})

Deno.test("touchPatch: a read never changes status", () => {
  assertEquals(touchPatch({ status: "done" }, NOW, { read: true }), { updated_at: NOW })
  assertEquals(touchPatch({ status: "stopped" }, NOW, { read: true }), { updated_at: NOW })
  assertEquals(touchPatch({ status: "working" }, NOW, { read: true }), { updated_at: NOW })
})

Deno.test("touchPatch: a write makes a done or stopped session working again", () => {
  assertEquals(touchPatch({ status: "done" }, NOW), { updated_at: NOW, status: "working", ended_at: null })
  assertEquals(touchPatch({ status: "stopped" }, NOW), { updated_at: NOW, status: "working", ended_at: null })
})

Deno.test("statusPatch: working clears the question", () => {
  assertEquals(statusPatch({ status: "working", now_doing: "Editing" }, NOW), {
    status: "working",
    waiting_for: null,
    ended_at: null,
    updated_at: NOW,
    now_doing: "Editing",
  })
})

Deno.test("statusPatch: waiting stores the question, status stays working", () => {
  assertEquals(statusPatch({ status: "waiting", question: "Stripe or PayPal?" }, NOW), {
    status: "working",
    waiting_for: "Stripe or PayPal?",
    ended_at: null,
    updated_at: NOW,
  })
})

Deno.test("statusPatch: done clears the question and sets ended_at", () => {
  assertEquals(statusPatch({ status: "done" }, NOW), {
    status: "done",
    waiting_for: null,
    ended_at: NOW,
    updated_at: NOW,
  })
})

Deno.test("isWaiting: a flagged card or a session question", () => {
  assertEquals(isWaiting({ needs_you_count: 0, waiting_for: null }), false)
  assertEquals(isWaiting({ needs_you_count: 2, waiting_for: null }), true)
  assertEquals(isWaiting({ needs_you_count: 0, waiting_for: "Which?" }), true)
})

Deno.test("toolLabel names the actor in card activity", () => {
  assertEquals(toolLabel("claude-code"), "Claude Code")
  assertEquals(toolLabel("codex"), "Codex")
  assertEquals(toolLabel("chatgpt"), "ChatGPT")
  assertEquals(toolLabel("other"), "Agent")
  assertEquals(toolLabel("anything"), "Agent")
})
