// The tools' database calls. Thin: load rows with the service-role client,
// always filtered to the key's user (sessions by user_id, boards and projects
// by owner_id), run guard.ts, apply cardOps.ts's decision, write.
//
// The service role skips RLS, so the filters and guards here are the security
// boundary. Never trust an id from the agent, or a stored agent_sessions.project_id
// (its owner can point it anywhere): every row is re-checked against ctx.userId.

import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2"
import type { CallTool } from "./protocol.ts"
import {
  type Activity,
  type CardRow,
  cardView,
  type ColumnRow,
  isWaiting,
  KIND_ICON,
  newItemId,
  planCardUpdate,
  removedColumn,
  ROLE_COLUMNS,
  roleColumn,
  statusPatch,
  toolLabel,
  touchPatch,
} from "./cardOps.ts"
import { loadCardLabels, syncCardLabels } from "./labels.ts"
import { canUseProject, canUseSession, canWriteBoard, canWriteCard, type Verdict } from "./guard.ts"
import {
  type Result,
  validateGetSession,
  validateListProjects,
  validatePlanCards,
  validateSetStatus,
  validateStartSession,
  validateUpdateCard,
} from "./validate.ts"

type Ctx = { userId: string; keyId: string }
type Admin = SupabaseClient
type Session = {
  id: string
  user_id: string
  tool: string
  title: string
  status: string
  waiting_for: string | null
  needs_you_count: number
}
type Board = { id: string; name: string; owner_id: string; agent_session_id: string | null; archived_at: string | null }

const SESSION_FIELDS = "id, user_id, tool, title, status, waiting_for, needs_you_count"
const BOARD_FIELDS = "id, name, owner_id, agent_session_id, archived_at"
const CARD_FIELDS =
  "id, board_id, column_id, position, title, description, completed, agent_note, agent_needs_you, checklist, archived, icon, agent_kind, agent_estimate_min, agent_tests, agent_files, agent_links, agent_outcome, agent_blocked, agent_failed, agent_needs_you_kind, agent_work_seconds, agent_doing_since"

// An error the agent should read. Anything else becomes the protocol's generic
// "Something went wrong" (and is logged).
class ToolError extends Error {}

function need<T>(r: Result<T>): T {
  if (!r.ok) throw new ToolError(r.message)
  return r.value
}

function check(v: Verdict) {
  if (!v.ok) throw new ToolError(v.message)
}

// deno-lint-ignore no-explicit-any
async function db<T = any>(q: PromiseLike<{ data: unknown; error: { message: string } | null }>, what: string): Promise<T> {
  const { data, error } = await q
  if (error) throw new Error(`${what}: ${error.message}`)
  return data as T
}

// Logged, never fails the call (as the app's logActivity).
async function bestEffort(q: PromiseLike<{ error: { message: string } | null }>, what: string) {
  try {
    const { error } = await q
    if (error) console.error(`mcp: ${what} failed:`, error.message)
  } catch (e) {
    console.error(`mcp: ${what} failed:`, e)
  }
}

const now = () => new Date().toISOString()

// ------------------------------------------------------------ loaders (always user-scoped)

async function loadSession(admin: Admin, ctx: Ctx, sessionId: string | null): Promise<Session | null> {
  if (!sessionId) return null
  return await db<Session | null>(
    admin.from("agent_sessions").select(SESSION_FIELDS).eq("id", sessionId).eq("user_id", ctx.userId).maybeSingle(),
    "load session",
  )
}

async function loadBoard(admin: Admin, ctx: Ctx, boardId: string | null): Promise<Board | null> {
  if (!boardId) return null
  return await db<Board | null>(
    admin.from("boards").select(BOARD_FIELDS).eq("id", boardId).eq("owner_id", ctx.userId).maybeSingle(),
    "load board",
  )
}

async function loadColumns(admin: Admin, boardId: string): Promise<(ColumnRow & { position: number })[]> {
  return await db(
    admin.from("columns").select("id, title, agent_role, position").eq("board_id", boardId).order("position"),
    "load columns",
  )
}

async function nextPosition(admin: Admin, columnId: string): Promise<number> {
  const rows = await db<{ position: number }[]>(
    admin.from("cards").select("position").eq("column_id", columnId).order("position", { ascending: false }).limit(1),
    "load positions",
  )
  return rows.length ? rows[0].position + 1 : 0
}

async function touch(admin: Admin, ctx: Ctx, session: Session, opts: { read?: boolean; currentCardId?: string } = {}) {
  const patch = touchPatch(session, now(), opts)
  if (opts.currentCardId) patch.current_card_id = opts.currentCardId
  await bestEffort(
    admin.from("agent_sessions").update(patch).eq("id", session.id).eq("user_id", ctx.userId),
    "touch session",
  )
}

function activityRows(ctx: Ctx, session: Session, card: { id: string; board_id: string; title: string; icon?: string | null }, list: Activity[]) {
  return list.map((a) => ({
    card_id: card.id,
    board_id: card.board_id,
    user_id: ctx.userId,
    actor_name: toolLabel(session.tool),
    action: a.action,
    detail: a.detail,
    meta: { card_title: card.title, card_icon: card.icon ?? null, ...(a.meta ?? {}) },
  }))
}

// ------------------------------------------------------------ tools

async function startSession(admin: Admin, ctx: Ctx, args: unknown) {
  const v = need(validateStartSession(args))

  let projectId: string | null = null
  let createdProjectId: string | null = null
  if (v.project && "id" in v.project) {
    const project = await db<{ id: string; owner_id: string; archived_at: string | null } | null>(
      admin.from("projects").select("id, owner_id, archived_at").eq("id", v.project.id).eq("owner_id", ctx.userId).maybeSingle(),
      "load project",
    )
    check(canUseProject(project, ctx.userId))
    projectId = project!.id
  }

  const sessionId = crypto.randomUUID()
  const boards = v.boards.map((b) => ({ id: crypto.randomUUID(), name: b.name }))
  try {
    if (v.project && "name" in v.project) {
      createdProjectId = crypto.randomUUID()
      await db(
        admin.from("projects").insert({ id: createdProjectId, owner_id: ctx.userId, name: v.project.name }),
        "create project",
      )
      projectId = createdProjectId
    }

    // The session first: a trigger rejects a board whose session belongs to
    // someone other than the board's owner.
    await db(
      admin.from("agent_sessions").insert({
        id: sessionId,
        user_id: ctx.userId,
        key_id: ctx.keyId,
        tool: v.tool,
        title: v.title,
        status: "working",
        project_id: projectId,
      }),
      "create session",
    )
    await db(
      admin.from("boards").insert(boards.map((b) => ({
        id: b.id,
        name: b.name,
        owner_id: ctx.userId,
        workspace_id: null,
        project_id: projectId,
        agent_session_id: sessionId,
      }))),
      "create boards",
    )
    const columns = boards.flatMap((b) =>
      ROLE_COLUMNS.map((r, i) => ({ id: crypto.randomUUID(), board_id: b.id, title: r.title, position: i, agent_role: r.role }))
    )
    await db(admin.from("columns").insert(columns), "create columns")

    return {
      session_id: sessionId,
      ...(projectId ? { project_id: projectId } : {}),
      boards: boards.map((b) => {
        const mine = columns.filter((c) => c.board_id === b.id)
        const idOf = (role: string) => mine.find((c) => c.agent_role === role)!.id
        return { id: b.id, name: b.name, columns: { todo: idOf("todo"), doing: idOf("doing"), done: idOf("done") } }
      }),
    }
  } catch (e) {
    // Undo what was made; every id here was created by this call.
    const ids = boards.map((b) => b.id)
    await bestEffort(admin.from("boards").delete().in("id", ids).eq("owner_id", ctx.userId), "roll back boards")
    await bestEffort(admin.from("agent_sessions").delete().eq("id", sessionId).eq("user_id", ctx.userId), "roll back session")
    if (createdProjectId) {
      await bestEffort(
        admin.from("projects").delete().eq("id", createdProjectId).eq("owner_id", ctx.userId),
        "roll back project",
      )
    }
    throw e
  }
}

async function listProjects(admin: Admin, ctx: Ctx, args: unknown) {
  need(validateListProjects(args))
  return await db<{ id: string; name: string }[]>(
    admin.from("projects").select("id, name").eq("owner_id", ctx.userId).is("archived_at", null)
      .order("updated_at", { ascending: false }).limit(200),
    "list projects",
  )
}

async function planCards(admin: Admin, ctx: Ctx, args: unknown) {
  const v = need(validatePlanCards(args))
  const session = await loadSession(admin, ctx, v.session_id)
  check(canUseSession(session, ctx.userId))
  const board = await loadBoard(admin, ctx, v.board_id)
  // The board must be this session's own.
  check(canWriteBoard(board, [session!]))

  const todo = roleColumn(await loadColumns(admin, board!.id), "todo")
  if (!todo) throw new ToolError(removedColumn("todo"))

  const start = await nextPosition(admin, todo.id)
  const first = await db<number>(
    admin.rpc("agent_next_task_numbers", { p_board: board!.id, p_count: v.cards.length }),
    "reserve task numbers",
  )
  const rows = v.cards.map((c, i) => ({
    id: crypto.randomUUID(),
    board_id: board!.id,
    column_id: todo.id,
    position: start + i,
    task_number: first + i,
    title: c.title,
    description: c.description,
    checklist: c.checklist.map((text) => ({ id: newItemId(), text, done: false })),
    assignees: c.assignee ? [c.assignee] : [],
    completed: false,
    ...(c.kind ? { agent_kind: c.kind, icon: KIND_ICON[c.kind] } : {}),
    ...(c.estimate_min !== undefined ? { agent_estimate_min: c.estimate_min } : {}),
  }))
  await db(admin.from("cards").insert(rows), "create cards")
  // Labels are on the board's own label set; a failure here is the call's failure.
  for (let i = 0; i < rows.length; i++) {
    const labels = v.cards[i].labels
    if (labels?.length) await syncCardLabels(admin, board!.id, rows[i].id, labels)
  }
  // Touched only once the write landed: a failed call leaves the session as it was.
  await touch(admin, ctx, session!)
  await bestEffort(
    admin.from("card_activity").insert(
      rows.flatMap((r) => activityRows(ctx, session!, r, [{ action: "created", detail: null }])),
    ),
    "log activity",
  )
  return rows.map((r) => ({ id: r.id, title: r.title }))
}

async function updateCard(admin: Admin, ctx: Ctx, args: unknown) {
  const { card_id, ...changes } = need(validateUpdateCard(args))

  // Cards have no owner column: reach the user through the board (owner_id)
  // and the board's session (user_id). Every miss reads "Not found".
  const card = await db<(CardRow & { board_id: string; archived: boolean; icon: string | null }) | null>(
    admin.from("cards").select(CARD_FIELDS).eq("id", card_id).maybeSingle(),
    "load card",
  )
  const board = card ? await loadBoard(admin, ctx, card.board_id) : null
  const session = board ? await loadSession(admin, ctx, board.agent_session_id) : null
  check(canWriteCard(card, board, session ? [session] : []))

  const columns = await loadColumns(admin, board!.id)
  const plan = planCardUpdate(card!, columns, changes)
  if ("error" in plan) throw new ToolError(plan.error)

  let updated = card!
  if (Object.keys(plan.patch).length) {
    const patch = { ...plan.patch }
    if (typeof patch.column_id === "string") patch.position = await nextPosition(admin, patch.column_id)
    const row = await db<typeof card>(
      admin.from("cards").update(patch).eq("id", card!.id).eq("board_id", board!.id).eq("archived", false)
        .select(CARD_FIELDS).maybeSingle(),
      "update card",
    )
    if (!row) throw new ToolError("Not found") // archived or moved off the board meanwhile
    updated = row
    if (plan.activity.length) {
      await bestEffort(admin.from("card_activity").insert(activityRows(ctx, session!, updated, plan.activity)), "log activity")
    }
  }
  // Touched only once the write landed (or an empty patch passed its checks).
  let labels: string[]
  if (changes.labels !== undefined) labels = await syncCardLabels(admin, board!.id, updated.id, changes.labels)
  else labels = (await loadCardLabels(admin, [updated.id])).get(updated.id) ?? []
  await touch(admin, ctx, session!, { currentCardId: updated.id })

  const { title: _title, ...view } = cardView(updated, columns, labels)
  return view
}

async function setStatus(admin: Admin, ctx: Ctx, args: unknown) {
  const { session_id, ...status } = need(validateSetStatus(args))
  const session = await loadSession(admin, ctx, session_id)
  check(canUseSession(session, ctx.userId))
  const row = await db<{ status: string; waiting_for: string | null; needs_you_count: number } | null>(
    admin.from("agent_sessions").update(statusPatch(status, now())).eq("id", session_id).eq("user_id", ctx.userId)
      .select("status, waiting_for, needs_you_count").maybeSingle(),
    "set status",
  )
  if (!row) throw new ToolError("Not found")
  return { status: row.status, waiting: isWaiting(row) }
}

async function getSession(admin: Admin, ctx: Ctx, args: unknown) {
  const { session_id } = need(validateGetSession(args))
  const session = await loadSession(admin, ctx, session_id)
  check(canUseSession(session, ctx.userId))
  await touch(admin, ctx, session!, { read: true }) // a read: updated_at only, status unchanged

  const boards = await db<{ id: string; name: string }[]>(
    admin.from("boards").select("id, name").eq("agent_session_id", session_id).eq("owner_id", ctx.userId)
      .is("archived_at", null).order("created_at"),
    "load boards",
  )
  const ids = boards.map((b) => b.id)
  const columns = ids.length
    ? await db<(ColumnRow & { board_id: string })[]>(
      admin.from("columns").select("id, board_id, title, agent_role, position").in("board_id", ids).order("position"),
      "load columns",
    )
    : []
  const cards = ids.length
    ? await db<CardRow[]>(
      admin.from("cards").select(CARD_FIELDS).in("board_id", ids).eq("archived", false).order("position"),
      "load cards",
    )
    : []
  const labelsOf = await loadCardLabels(admin, cards.map((c) => c.id))

  return {
    title: session!.title,
    status: session!.status,
    waiting: isWaiting(session!),
    boards: boards.map((b) => {
      const cols = columns.filter((c) => c.board_id === b.id)
      return {
        id: b.id,
        name: b.name,
        columns: cols.map((col) => ({
          role: col.agent_role,
          title: col.title,
          cards: cards.filter((c) => c.column_id === col.id).map((c) => {
            const { column: _column, ...view } = cardView(c, cols, labelsOf.get(c.id) ?? [])
            return view
          }),
        })),
      }
    }),
  }
}

// ------------------------------------------------------------ dispatch

const HANDLERS: Record<string, (admin: Admin, ctx: Ctx, args: unknown) => Promise<unknown>> = {
  start_session: startSession,
  list_projects: listProjects,
  plan_cards: planCards,
  update_card: updateCard,
  set_status: setStatus,
  get_session: getSession,
}

export function makeCallTool(admin: Admin, ctx: Ctx): CallTool {
  return async (name, args) => {
    const handler = HANDLERS[name]
    if (!handler) return { text: `Unknown tool: ${name}`, isError: true }
    try {
      return { text: JSON.stringify(await handler(admin, ctx, args)) }
    } catch (e) {
      if (e instanceof ToolError) return { text: e.message, isError: true }
      console.error(`mcp: ${name} failed:`, e)
      throw e // the protocol answers "Something went wrong in Kolumn. Try again."
    }
  }
}
