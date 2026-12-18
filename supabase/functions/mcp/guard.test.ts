import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts"
import { canUseProject, canUseSession, canWriteBoard, canWriteCard } from "./guard.ts"

const USER = "user-1"
const SESSIONS = [{ id: "s1", user_id: USER }, { id: "s2", user_id: USER }]
const board = (over: Record<string, unknown> = {}) => ({ id: "b1", agent_session_id: "s1", archived_at: null, ...over })
const NOT_FOUND = { ok: false, message: "Not found" }

Deno.test("canWriteBoard: a live board of one of the user's sessions", () => {
  assertEquals(canWriteBoard(board(), SESSIONS), { ok: true })
  assertEquals(canWriteBoard(board({ agent_session_id: "s2" }), SESSIONS), { ok: true })
})

Deno.test("canWriteBoard: archived answers so", () => {
  assertEquals(canWriteBoard(board({ archived_at: "2026-12-15T09:00:00Z" }), SESSIONS), {
    ok: false,
    message: "That board was archived in Kolumn",
  })
})

Deno.test("canWriteBoard: anything else is Not found", () => {
  assertEquals(canWriteBoard(board({ agent_session_id: null }), SESSIONS), NOT_FOUND) // the user's own board
  assertEquals(canWriteBoard(board({ agent_session_id: "someone-elses" }), SESSIONS), NOT_FOUND)
  assertEquals(canWriteBoard(undefined, SESSIONS), NOT_FOUND) // deleted or never existed
  assertEquals(canWriteBoard(null, SESSIONS), NOT_FOUND)
  assertEquals(canWriteBoard(board(), []), NOT_FOUND)
  // An archived board of someone else's session must not reveal it is archived.
  assertEquals(canWriteBoard(board({ agent_session_id: "someone-elses", archived_at: "2026-12-15" }), SESSIONS), NOT_FOUND)
})

Deno.test("canWriteCard: a live card on the board", () => {
  assertEquals(canWriteCard({ id: "c1", board_id: "b1", archived: false }, board(), SESSIONS), { ok: true })
})

Deno.test("canWriteCard: missing, archived or off-board cards are Not found", () => {
  assertEquals(canWriteCard(undefined, board(), SESSIONS), NOT_FOUND)
  assertEquals(canWriteCard({ id: "c1", board_id: "b1", archived: true }, board(), SESSIONS), NOT_FOUND)
  assertEquals(canWriteCard({ id: "c1", board_id: "b9", archived: false }, board(), SESSIONS), NOT_FOUND)
  assertEquals(canWriteCard({ id: "c1", board_id: "b1", archived: false }, undefined, SESSIONS), NOT_FOUND)
})

Deno.test("canWriteCard: a card on an archived session board says the board was archived", () => {
  assertEquals(canWriteCard({ id: "c1", board_id: "b1", archived: false }, board({ archived_at: "x" }), SESSIONS), {
    ok: false,
    message: "That board was archived in Kolumn",
  })
})

Deno.test("canUseSession: only the user's own", () => {
  assertEquals(canUseSession({ id: "s1", user_id: USER }, USER), { ok: true })
  assertEquals(canUseSession({ id: "s1", user_id: "user-2" }, USER), NOT_FOUND)
  assertEquals(canUseSession(undefined, USER), NOT_FOUND)
})

Deno.test("canUseProject: owner only", () => {
  assertEquals(canUseProject({ id: "p1", owner_id: USER }, USER), { ok: true })
  assertEquals(canUseProject({ id: "p1", owner_id: "user-2" }, USER), NOT_FOUND)
  assertEquals(canUseProject(undefined, USER), NOT_FOUND)
  assertEquals(canUseProject(null, USER), NOT_FOUND)
})

Deno.test("canUseProject: an archived project is Not found", () => {
  assertEquals(canUseProject({ id: "p1", owner_id: USER, archived_at: "2026-12-15T09:00:00Z" }, USER), NOT_FOUND)
  assertEquals(canUseProject({ id: "p1", owner_id: USER, archived_at: null }, USER), { ok: true })
})
