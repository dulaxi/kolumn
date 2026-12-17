// The six tools Kolumn offers an agent. Descriptions are written for the agent
// reading tools/list. Limits mirror validate.ts's LIMITS.

import type { ToolDef } from "./protocol.ts"
import { KINDS, LIMITS } from "./validate.ts"

const id = (what: string) => ({ type: "string", format: "uuid", description: what })
const clearable = (max: number, what: string) => ({
  type: ["string", "null"],
  maxLength: max,
  description: what,
})
const checklistStrings = (what: string) => ({
  type: "array",
  maxItems: LIMITS.checklistItems,
  items: { type: "string", minLength: 1, maxLength: LIMITS.checklistText },
  description: what,
})

const kindProp = {
  type: "string",
  enum: [...KINDS],
  description: "What sort of work the card is; picks its icon.",
}
const labelsProp = {
  type: "array",
  maxItems: LIMITS.labels,
  items: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description:
    "Up to 4 short labels, e.g. an area (\"Frontend\") or a file path (\"src/pricing\"). Replaces the card's labels.",
}
const estimateProp = { type: "integer", minimum: 1, maximum: LIMITS.estimateMax, description: "Your estimate in minutes." }
const url = { type: "string", maxLength: 500 }

export const TOOLS: ToolDef[] = [
  {
    name: "start_session",
    description:
      "Start tracking a piece of work in Kolumn. Call this once at the start, before anything else. " +
      "Creates one board per entry in `boards`, each with three columns: To do (todo), In progress (doing), Done (done). " +
      "Use one board for small work; for big work use several boards inside a project. " +
      "To put the boards in an existing project, call list_projects and pass `project: { id }`; " +
      "`project: { name }` creates a new project. Returns the session id and each board's id; keep them for the other tools.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", minLength: 1, maxLength: LIMITS.title, description: "What this session is about, e.g. \"Landing page redesign\"." },
        tool: {
          type: "string",
          enum: ["claude-code", "codex", "chatgpt", "other"],
          description: "Which agent you are. Shown to the user beside the session.",
        },
        project: {
          type: "object",
          description: "Optional. Either { id } of a project from list_projects, or { name } to create one.",
          properties: {
            id: id("An existing project's id, from list_projects."),
            name: { type: "string", minLength: 1, maxLength: LIMITS.projectName, description: "Name for a new project." },
          },
        },
        boards: {
          type: "array",
          minItems: 1,
          maxItems: LIMITS.boards,
          description: "The boards to create, 1 to 10.",
          items: {
            type: "object",
            properties: { name: { type: "string", minLength: 1, maxLength: LIMITS.boardName } },
            required: ["name"],
          },
        },
      },
      required: ["title", "boards"],
    },
  },
  {
    name: "list_projects",
    description:
      "List the user's projects (id and name), so a request like \"track this in my Website project\" can be matched " +
      "to a project id for start_session.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "plan_cards",
    description:
      "Add cards to a session board's To do column, in the order given (1 to 50 per call). " +
      "One card per task you plan to do. Use `checklist` for a task's steps and `assignee` for a sub-agent's name " +
      "(e.g. \"Codex · agent 2\"). Send `kind`, `labels` and `estimate_min` when you know them. Returns each new card's id; keep them for update_card.",
    inputSchema: {
      type: "object",
      properties: {
        session_id: id("From start_session."),
        board_id: id("A board of this session, from start_session."),
        cards: {
          type: "array",
          minItems: 1,
          maxItems: LIMITS.cardsPerCall,
          items: {
            type: "object",
            properties: {
              title: { type: "string", minLength: 1, maxLength: LIMITS.title },
              description: { type: "string", maxLength: LIMITS.description, description: "Markdown." },
              checklist: checklistStrings("The task's steps, all open."),
              assignee: { type: "string", maxLength: LIMITS.assignee, description: "Who does this card, if not you." },
              kind: kindProp,
              labels: labelsProp,
              estimate_min: estimateProp,
            },
            required: ["title"],
          },
        },
      },
      required: ["session_id", "board_id", "cards"],
    },
  },
  {
    name: "update_card",
    description:
      "Keep a card current as you work. Send only the fields that change. " +
      "`column` moves it: \"doing\" when you start it, \"done\" when it is finished. " +
      "`note` is a short live line of what you are doing on it right now; it shows only while the card is in doing " +
      "and is cleared when the card leaves doing. " +
      "`needs_you` highlights the card with what you need from the user (a question, or \"check this\") in any column; " +
      "set it to null once the user has answered you. Moving the card does not clear it. " +
      "`checklist` replaces the whole checklist (mark steps done with { text, done: true }); `add_checklist` appends open steps. " +
      "`kind` and `labels` describe the card; `estimate_min` is your guess in minutes. " +
      "Send `files` after each edit with every file changed on this card so far (path, added, removed). " +
      "Send `tests` after each test run ({ passed, failed, failing } with the names of failing tests). " +
      "`links` holds { pr: { number, url?, state? }, commit: { sha, url?, at? } } (`at` is the commit's ISO time). `blocked` is one line on what holds the card up (null clears it). " +
      "`outcome` is one line for when the card is done. " +
      "`failed` when you stopped on this card because something broke; moving the card back to doing clears it. " +
      "`needs_you_kind: review` asks the user to check finished work; the default is a question. " +
      "Calling this marks the card as the one you are on now. " +
      "Returns the card with its column, note, needs_you, checklist and these fields.",
    inputSchema: {
      type: "object",
      properties: {
        card_id: id("From plan_cards or get_session."),
        column: { type: "string", enum: ["todo", "doing", "done"] },
        note: clearable(LIMITS.note, "What you are doing on this card now. null clears it."),
        needs_you: clearable(LIMITS.needsYou, "What you need from the user on this card. null clears it."),
        checklist: {
          type: "array",
          maxItems: LIMITS.checklistItems,
          description: "The full checklist, replacing the current one. A plain string is an open step.",
          items: {
            anyOf: [
              { type: "string", minLength: 1, maxLength: LIMITS.checklistText },
              {
                type: "object",
                properties: {
                  text: { type: "string", minLength: 1, maxLength: LIMITS.checklistText },
                  done: { type: "boolean" },
                },
                required: ["text"],
              },
            ],
          },
        },
        add_checklist: checklistStrings("Steps to append, open."),
        title: { type: "string", minLength: 1, maxLength: LIMITS.title },
        description: { type: "string", maxLength: LIMITS.description, description: "Markdown. Replaces the current one." },
        kind: kindProp,
        labels: labelsProp,
        estimate_min: { ...estimateProp, type: ["integer", "null"], description: "Your estimate in minutes. null clears it." },
        tests: {
          type: ["object", "null"],
          description: "The latest test run on this card. null clears it.",
          properties: {
            passed: { type: "integer", minimum: 0 },
            failed: { type: "integer", minimum: 0 },
            failing: { type: "array", maxItems: LIMITS.failingNames, items: { type: "string", maxLength: LIMITS.checklistText } },
          },
          required: ["passed", "failed"],
        },
        files: {
          type: ["array", "null"],
          maxItems: LIMITS.files,
          description: "Every file changed on this card so far, replacing the list. null clears it.",
          items: {
            type: "object",
            properties: {
              path: { type: "string", minLength: 1, maxLength: LIMITS.path },
              added: { type: "integer", minimum: 0 },
              removed: { type: "integer", minimum: 0 },
            },
            required: ["path", "added", "removed"],
          },
        },
        links: {
          type: ["object", "null"],
          description: "Links for this card. null clears them.",
          properties: {
            pr: {
              type: "object",
              properties: { number: { type: "integer", minimum: 1 }, url, state: { type: "string", enum: ["open", "merged", "closed"] } },
              required: ["number"],
            },
            commit: {
              type: "object",
              properties: { sha: { type: "string", maxLength: 64 }, url, at: { type: "string", format: "date-time", maxLength: 64, description: "When the commit was made (ISO)." } },
              required: ["sha"],
            },
          },
        },
        outcome: clearable(LIMITS.outcome, "One line for when the card is done. null clears it."),
        blocked: clearable(LIMITS.blocked, "What holds the card up. null clears it."),
        failed: clearable(LIMITS.failed, "Why you stopped on this card because something broke. null clears it."),
        needs_you_kind: {
          type: "string",
          enum: ["question", "review"],
          description: "With needs_you: \"review\" asks the user to check finished work; \"question\" (default) asks something.",
        },
      },
      required: ["card_id"],
    },
  },
  {
    name: "set_status",
    description:
      "Set the whole session's status. \"working\" while you work (with an optional `now_doing` line). " +
      "\"waiting\" when you are blocked on the user for something that belongs to no single card; `question` is required " +
      "and is shown to the user. Going back to \"working\" clears the question. For a question about one card, " +
      "use update_card's needs_you instead. \"done\" when the work is finished; call it last. " +
      "\"paused\" only when you knowingly stop until a time: send `resumes_at` (an ISO time within 7 days) and optionally `reason`. " +
      "\"error\" when the session stopped because something broke; `reason` is required.",
    inputSchema: {
      type: "object",
      properties: {
        session_id: id("From start_session."),
        status: { type: "string", enum: ["working", "waiting", "done", "paused", "error"] },
        now_doing: clearable(LIMITS.note, "A short line of what you are doing now."),
        question: { type: "string", minLength: 1, maxLength: LIMITS.needsYou, description: "Required when status is waiting." },
        resumes_at: { type: "string", format: "date-time", description: "When status is paused: when you will carry on." },
        reason: { type: "string", maxLength: LIMITS.reason, description: "Why paused, or what failed (required for error)." },
      },
      required: ["session_id", "status"],
    },
  },
  {
    name: "get_session",
    description:
      "Read back a session: its status and every board's columns and cards, with each card's note, needs_you, " +
      "needs_you_kind, checklist, labels, kind, estimate_min, tests, files, links, outcome, blocked and failed. " +
      "Use it to pick up where you left off, e.g. after your context was reset. The user may have moved, " +
      "edited or removed cards in Kolumn; this shows the board as it is now.",
    inputSchema: {
      type: "object",
      properties: { session_id: id("From start_session.") },
      required: ["session_id"],
    },
  },
]
