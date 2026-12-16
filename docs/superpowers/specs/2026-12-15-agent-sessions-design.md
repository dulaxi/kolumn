# Agent sessions — design

Status: draft for owner approval (2026-12-15).

## Intent

Kolumn becomes the place you watch your own AI agents work. When you tell an
agent — Claude Code, Codex, later ChatGPT — to "track this in Kolumn", it
creates a board (or a project with several boards) for that piece of work,
plans it as cards, and keeps the cards moving as it goes: each card's
checklist is that piece's own task list, and a live line on the card says
what the agent is doing right now. A page lists every session with its
status, so you can see at a glance which agent is working, which is
waiting for you, and which is done.

Why: the owner runs several agents and wants one place to keep track of
what each is doing, in Kolumn's own terms (projects, boards, cards), in
real time.

## Decisions (owner)

- **Who it's for:** you, watching your own agents. Sessions are private to
  their owner; no workspace sharing in this version.
- **When a session gets a board:** only when asked ("track this in
  Kolumn", or a standing line in the agent's instructions for a project).
  Never automatically for every session.
- **Watch only:** the agent writes, you read. Your edits to a session's
  board do not reach the agent. Cards are shaped so two-way can be added
  later without changing them (see Data).
- **Approach:** a Kolumn MCP server, in two steps — (1) personal access
  keys, for Claude Code and Codex; (2) "Sign in with Kolumn" (OAuth), for
  ChatGPT.

## Goals

- Connect Claude Code or Codex to Kolumn in under a minute: make a key,
  copy one command / config block, done.
- An agent can start a session, lay out its plan as cards (on one board,
  or as a project with several boards), move cards across To do / In
  progress / Done, tick checklist items, set a "now doing" line per card,
  flag any card as needing you (in whatever column it sits), and set its
  own status (working / waiting for you / done).
- The Agents page shows every session live, "waiting for you" most
  prominent; a session opens its board.
- Session boards are ordinary Kolumn boards: everything you can do with a
  board (pin, archive, move to a project, share later) works on them.

## Non-goals (this version)

- Steering agents from the board (two-way).
- Claude Code hooks that report without the agent's cooperation.
- Workspace/team visibility of sessions.
- ChatGPT in step 1 (it needs OAuth — step 2).
- Reworking the in-app AI chat (still parked).

## Anti-goals (failure even if it works)

- **An agent touches boards you made yourself.** A key may only change
  boards created through a session (and every card on them, including
  ones you added). It can create a board inside one of your existing
  projects; it can never edit or delete any other board, project or card.
  *(My call: ownership is per user, not per key — any of your keys can
  continue any of your sessions, so a revoked/rotated key or a hand-off
  from Claude Code to Codex keeps working. Revoking a key stops new
  calls with it; its sessions stay.)*
- **Clutter.** A sidebar full of tiny session boards. Sessions only exist
  when asked; finished sessions can be archived like any board.
- **A stale board that looks live.** If a "working" session goes quiet,
  the page says how long it's been quiet instead of pretending.

## Constraints

- Stack as today: Supabase (Postgres, Realtime, Edge Functions), React
  page in the existing app. DESIGN.md governs every surface; run the
  `design-review` skill before merge.
- The MCP endpoint is a new edge function, `supabase/functions/mcp/`,
  speaking MCP's Streamable HTTP transport. It is separate from the parked
  `chat` function; it may reuse board/card write logic but must not change
  the chat function's behaviour.
- Edge functions authenticate with the service role here (an access key is
  not a Supabase JWT), so **every query is scoped by hand** to the key's
  user and to session-created boards. Never trust a client-supplied user
  or board id without that check.
- Keys are stored hashed (SHA-256 of a high-entropy secret, shown once).
  A key has a name, a short visible prefix (`kol_ab12…`), last-used time,
  and can be revoked. Rate-limit per key.
- `global_task_number` and assignee mirrors are DB-maintained (see
  CLAUDE.md); the function must write cards the same way the app does.
- **Free for everyone** (owner, 2026-12-15: no paid features until the app
  finds its audience). No tier checks in the function; the Agents nav row
  drops Builder's free-tier dimming; pricing copy is unchanged.

## Approaches considered

1. **Kolumn MCP server** — agents call Kolumn tools. Covers Claude Code,
   Codex and ChatGPT with one integration; relies on the agent choosing
   to report (mitigated by the "track this in Kolumn" instruction).
   **Picked.**
2. **Claude Code hooks only** — mirror Claude Code's own to-do list
   automatically. Never forgets, but Claude Code only, and only knows the
   to-do list, not "now doing".
3. **Both** — 1 now, 2 later as an optional boost. (Remains possible
   after this ships.)

## The shape of it

### Data

- `agent_keys` — `id, user_id, name, prefix, secret_hash, created_at,
  last_used_at, revoked_at`. RLS: owner reads/revokes their own; only the
  edge function verifies.
- `agent_sessions` — `id, user_id, key_id, tool ('claude-code' | 'codex' |
  'chatgpt' | 'other'), title, status ('working' | 'waiting' | 'done' |
  'stopped'), now_doing text, waiting_for text (the question, when
  waiting), project_id, board_ids uuid[] (or a join table — builder's
  call), started_at, updated_at, ended_at`. RLS: owner only. Realtime on.
- `boards.agent_session_id` (nullable) — marks a board as created by a
  session; this is what the ownership rule above checks.
- `columns.agent_role` (nullable: 'todo' | 'doing' | 'done') — set on a
  session board's three columns; renames and reorders keep it. If you
  delete one, `update_card` to that role answers with an error the agent
  can read ("the Done column was removed"). *(My call.)*
- `cards.agent_note` (nullable text) — the card's live "now doing" line.
  Cleared when the card leaves In progress.
- `cards.agent_needs_you` (nullable text) — what the agent needs from you
  on this card: a question, or "check this". Set = the card is
  highlighted, in whatever column it sits (a To do card blocked on a
  decision, an In progress card mid-question, a Done card waiting for your
  check). Moving the card does not clear it. (Two-way later can add
  fields beside these without changing them.)
- Progress per card uses the existing `checklist`. Sub-agents show as the
  card's assignee (free-text name, e.g. "Codex · agent 2") through
  `assignee_refs` as today.
- Each step writes a `card_activity` row with `actor_name` = the tool name,
  so the card's activity reads as the agent's log.

### Tools (MCP, step 1)

Small, intention-level tools rather than raw CRUD — easier for any agent
to use correctly:

- `start_session({ title, tool?, project?: { name } | { id }, boards: [{ name }] })`
  → session id, board ids. One board for small work; a project with
  several boards for big work — the agent decides from its instructions.
  Every session board gets exactly three columns, To do / In progress /
  Done, each stamped with a role (see Data). *(Fixed columns are my call,
  so `update_card`'s column always resolves, even after you rename or
  reorder them.)*
- `plan_cards({ session_id, board_id, cards: [{ title, description?, checklist?, assignee? }] })`
- `update_card({ card_id, column?: 'todo' | 'doing' | 'done', note?, needs_you?: string | null, checklist?, add_checklist?, title?, description? })`
  — `needs_you` flags the card with what the agent needs (the owner's
  pick, 2026-12-15: a highlight on the card, not a column, because a card
  in any column can need you). `null` clears it, once you've answered in
  the agent.
- **Waiting is derived:** a session is `waiting` while any of its cards is
  flagged, or while it has a session-level question (`set_status('waiting',
  question)`, for a question that belongs to no card). Otherwise it is
  whatever the agent last set.
- `set_status({ session_id, status, now_doing?, question? })`
- `get_session({ session_id })` — the agent re-reads its own board (e.g.
  after a context reset). Read-only; it does not make edits instructions.
- `list_projects()` — so "track this in my Website project" can resolve.

### The page

Replaces the placeholder `/build` page; the nav row is renamed (working
name **Agents**, icon from the existing set). Header: "Connect an agent".

```
Agents                                          Connect an agent
──────────────────────────────────────────────────────────────────
Waiting for you
◐ Codex         Fix checkout bug        "Use Stripe or keep PayPal?"   2m
──────────────────────────────────────────────────────────────────
● Claude Code   Landing page redesign   Editing Hero.jsx               now
                Website · 3 boards · 9/14 cards
● Claude Code   API cleanup             Quiet for 14 min
○ ChatGPT       Q3 launch plan          Done · 2h ago
```

- Rows follow the threads list's row pattern (sibling: `ChatListPage` /
  `ChatRow`); status dot colours from DESIGN.md's meanings (no new
  colours). "Waiting for you" is its own group at the top.
- A row opens the session's board (or project, for multi-board sessions).
- "Quiet for N min" when a working session hasn't updated in 10 minutes
  (threshold is the builder's call).
- **Ending a session** *(my call)*: the agent ends it with
  `set_status('done')`. You can also end one from its row (⋯ → "Mark as
  stopped") — that only changes the record, it never reaches the agent, so
  watch-only holds. A working session quiet for 24 hours becomes
  `stopped` on its own (checked when the page loads; no background job).
  Archiving or deleting a session's only board hides the session too.
- **Noticing "waiting for you"** *(my call)*: a count badge on the Agents
  row in the sidebar, live — the number of flagged cards (plus
  session-level questions) across your sessions, so the badge points at
  exactly what's waiting. No notifications or emails in this version.
- Empty state: what this is, plus "Connect an agent".

### Connect an agent

A dialog: name the key → generate → shown once with copy buttons and the
exact setup for each tool:

- Claude Code: `claude mcp add --transport http kolumn <url> --header "Authorization: Bearer <key>"`
- Codex: the `[mcp_servers.kolumn]` block for `~/.codex/config.toml`
- A suggested line for the agent's instructions:
  "Track this work in Kolumn: start a session, plan cards, keep them updated."

Keys are listed (name, prefix, last used) with Revoke — on the Agents page
or a Settings pane (builder's call; Settings has a sibling sessions list).

### On the board

A session board looks like any board, plus: a small agent badge in its
header (tool + status, and "2 need you" when cards are flagged), cards in
progress show their `agent_note` as a muted line, and the board marks the
in-progress card the way the composer's "working" mark does today.
Realtime already carries card changes.

**The "needs you" highlight.** A flagged card shows the agent's question
on the card itself and a highlight that stands out in any column. My
proposal: honey, DESIGN.md's warning colour (it already means "look at
this": overdue, offline). The exact look is shown as a light/dark image
for the owner's pick before it's built, and recorded in DESIGN.md. You can
dismiss a highlight from the card (⋯ → "Dismiss"): it clears the flag in
Kolumn only and never reaches the agent, so watch-only holds.

### Step 2 — ChatGPT

"Sign in with Kolumn" (OAuth 2.1 as MCP requires) so ChatGPT's connectors
can attach. Check what Supabase Auth's OAuth server support provides
before designing it; same tools, same rules. Planned separately once step
1 ships.

## Address agents connect to

**Now (owner, 2026-12-15):** build and test against the Supabase function
address, `https://<project>.supabase.co/functions/v1/mcp`. The setup
snippets read it from one constant, so it changes in one place.

**Before production — required:** move to a Kolumn address (e.g.
`https://kolumn.app/mcp`) proxied by `scripts/serve-prod.mjs` to the
function, once the domain's DNS is live. Hand out keys to anyone but the
owner only after that: every connected agent stores the address, so
changing it later breaks their setup. Step 2's OAuth also wants the Kolumn
address.

## Left to the builder

- MCP library inside the Deno edge function (official SDK or a lighter
  one), and request/response details.
- Join table vs array for a session's boards.
- Exact quiet threshold, rate limits, key format.
- Where the key list lives (Agents page vs Settings), following siblings.
- Icons and copy within DESIGN.md.
