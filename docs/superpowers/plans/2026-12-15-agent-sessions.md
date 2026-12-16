# Agent Sessions (step 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Claude Code and Codex connect to Kolumn with a personal key and keep a session board up to date (cards, columns, checklist, a "now doing" line, a "needs you" flag), and an Agents page shows every session live.

**Architecture:** A new Supabase edge function `mcp` speaks MCP's Streamable HTTP transport as stateless JSON-RPC (one POST in, one JSON reply out). It authenticates a `kol_…` key by its SHA-256 hash, then writes with the service role, scoping every query by hand to the key's user and to boards created by a session. The app reads `agent_sessions` over realtime; a DB trigger keeps each session's count of flagged cards.

**Tech Stack:** Deno edge function (no MCP SDK — hand-rolled JSON-RPC), Supabase Postgres/RLS/Realtime, React 19 + Zustand, Vitest, `deno test`.

**Spec:** `docs/superpowers/specs/2026-12-15-agent-sessions-design.md` (approved 2026-12-15). Step 2 (OAuth / ChatGPT) is a later plan.

**Branch:** `feat/agent-sessions` off `development`, in a worktree under `.claude/worktrees/agent-sessions`. Never merge or push; the owner decides.

## Global Constraints

- Free for everyone: no `profiles.tier` checks anywhere; the Agents nav row is never dimmed.
- Watch-only: nothing the user does in Kolumn is sent to an agent. "Mark as stopped" and "Dismiss" change Kolumn's records only.
- A key may change only boards whose `agent_session_id` belongs to a session of the key's user, and every card on those boards. It may read the user's projects and create a board inside one the user owns. It never edits or deletes any other board, project or card.
- Ownership is per user, not per key: any live key of the user can continue any of the user's sessions. Revoking a key blocks new calls with it; its sessions stay.
- Session boards get exactly three columns, titled `To do`, `In progress`, `Done`, with `agent_role` `todo`, `doing`, `done`.
- Address: test on `https://<project>.supabase.co/functions/v1/mcp`, read from one place (`mcpUrl()` in `src/lib/agentKeys.js`). Before production it moves to a Kolumn address (spec, "Address agents connect to"); not in this plan.
- Keys: `kol_` + 32 random bytes as base64url (43 chars); stored as lowercase hex SHA-256 of the whole key; shown once; `prefix` = first 12 chars of the key.
- DESIGN.md governs every surface; tokens only, Phosphor icons, `ui/` primitives first. Run the `design-review` skill before calling the branch done. Any visible look not already settled by DESIGN.md is shown to the owner as light + dark images and recorded in DESIGN.md.
- Don't touch the parked AI files (`supabase/functions/chat/`, `src/lib/{aiClient,pillAgentLoop,toolExecutor}.js`, chat UI).
- Commits: conventional with scope (`feat(agents):`, `feat(db):`, …), ending `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never commit `klay-fm/` or `docs/design-sheets/`.

## Review Focus

1. **An agent names a board or card that isn't a session's** (the user's own board, another user's, a deleted one) → the tool answers `isError` with "Not found" and nothing changes; it never reveals whether the id exists. Test: Task 4 `guard.test.ts`.
2. **The user archives or deletes a session board while the agent works** → writes to it answer `isError` "That board was archived in Kolumn" (archived) or "Not found" (deleted); the session disappears from the Agents page once no board of it is active. Tests: Task 4 guard, Task 6 `agentSessions.test.js`.
3. **The user renames, reorders or deletes a session column** → renames/reorders change nothing for the agent; moving to a deleted role answers `isError` "The Done column was removed" (role's title-cased name). Test: Task 4 `cardOps.test.ts`.
4. **A revoked, unknown or malformed key, or a flood of calls** → 401 with `WWW-Authenticate: Bearer` for bad keys; 429 after 120 calls in a minute per key. Tests: Task 3 `protocol.test.ts` / `auth.test.ts`, Task 1 SQL check.
5. **Oversized or wrong-typed arguments** (500 cards, a 50 KB note, a string where an array goes) → `isError` naming the field and the limit, nothing written. Test: Task 4 `validate.test.ts`.

---

### Task 1: Database

**Files:**
- Create: `supabase/migrations/2026-12-15-agent-sessions.sql`
- Modify: `supabase/schema.sql` (same objects, in their sections)

**Interfaces:**
- Produces: tables `agent_keys`, `agent_sessions`; columns `boards.agent_session_id`, `columns.agent_role`, `cards.agent_note`, `cards.agent_needs_you`; functions `agent_use_key(p_hash text)`, `agent_next_task_numbers(p_board uuid, p_count int)`.

- [ ] **Step 1: Write the migration.**
  - `agent_keys`: `id uuid pk default gen_random_uuid()`, `user_id uuid not null references auth.users on delete cascade`, `name text not null check (char_length(name) between 1 and 60)`, `prefix text not null`, `secret_hash text not null unique`, `created_at timestamptz default now()`, `last_used_at timestamptz`, `revoked_at timestamptz`, `window_started_at timestamptz`, `window_count int not null default 0`. RLS: owner `select`, `insert` (with check `user_id = auth.uid()`), `update`, `delete`.
  - `agent_sessions`: `id uuid pk default gen_random_uuid()`, `user_id uuid not null references auth.users on delete cascade`, `key_id uuid references agent_keys on delete set null`, `tool text not null default 'other' check (tool in ('claude-code','codex','chatgpt','other'))`, `title text not null check (char_length(title) between 1 and 200)`, `status text not null default 'working' check (status in ('working','done','stopped'))`, `now_doing text check (char_length(now_doing) <= 280)`, `waiting_for text check (char_length(waiting_for) <= 1000)`, `needs_you_count int not null default 0`, `project_id uuid references projects on delete set null`, `started_at timestamptz default now()`, `updated_at timestamptz default now()`, `ended_at timestamptz`. RLS: owner `select`, `update`, `delete` only (inserts come from the function). Add to `supabase_realtime` publication. Index `(user_id, updated_at desc)`.
  - "Waiting" is not a stored status: it is `needs_you_count > 0 or waiting_for is not null` (spec, "Waiting is derived").
  - `boards.agent_session_id uuid references agent_sessions on delete set null` + index; `columns.agent_role text check (agent_role in ('todo','doing','done'))`; `cards.agent_note text check (char_length(agent_note) <= 280)`; `cards.agent_needs_you text check (char_length(agent_needs_you) <= 1000)`.
  - Trigger function `agent_recount_needs_you()` (security definer, `search_path ''`): recomputes `needs_you_count` for the session(s) of the affected board(s) as the count of cards with `agent_needs_you is not null` on that session's non-archived boards. Fire it after insert/delete on `cards`, after update of `agent_needs_you, board_id` on `cards`, and after update of `archived_at, agent_session_id` on `boards`.
  - `agent_use_key(p_hash text) returns table (key_id uuid, user_id uuid, limited boolean)`: security definer; finds the unrevoked key; if `window_started_at` is null or older than 1 minute, resets the window to `now()` and count 1, else increments; sets `last_used_at = now()`; `limited = window_count > 120`. Returns no row for unknown/revoked keys.
  - `agent_next_task_numbers(p_board uuid, p_count int) returns int`: security definer; bumps `boards.next_task_number` by `p_count` and returns the first number of the block.
  - Both functions: `revoke all … from public, anon, authenticated; grant execute … to service_role`.
- [ ] **Step 2: Apply it** with the Supabase MCP `apply_migration` (name `agent_sessions`). It is additive only; the owner approved applying it with this plan.
- [ ] **Step 3: Check it** with `execute_sql`:
  - `select agent_use_key('nope')` → 0 rows.
  - `has_function_privilege('authenticated', 'public.agent_use_key(text)', 'execute')` → `false`.
  - `select count(*) from pg_publication_tables where pubname='supabase_realtime' and tablename='agent_sessions'` → 1.
  - `get_advisors` (security) shows no new warning for these objects.
- [ ] **Step 4: Mirror into `supabase/schema.sql`, commit** `feat(db): agent sessions tables, key check and needs-you count`.

### Task 2: Key helpers (app and function agree)

**Files:**
- Create: `src/lib/agentKeys.js`, `src/__tests__/agentKeys.test.js`
- Create: `supabase/functions/mcp/auth.ts`, `supabase/functions/mcp/auth.test.ts`

**Interfaces:**
- Produces (app): `generateAgentKey(): Promise<{ key: string, prefix: string, hash: string }>`; `hashAgentKey(key: string): Promise<string>`; `mcpUrl(supabaseUrl: string): string` → `` `${supabaseUrl}/functions/v1/mcp` ``; `setupSnippets(url: string, key: string): { claudeCode: string, codex: string, instruction: string }`.
- Produces (function): `hashAgentKey(key: string): Promise<string>`; `bearerKey(req: Request): string | null` (returns the key only if it matches `/^kol_[A-Za-z0-9_-]{43}$/`).

- [ ] **Step 1: Write the failing tests.**
  - Both sides: `hashAgentKey('kol_test')` → `'7f97a7d3dc9c72772558c944822d7e0eb113bb2a3f37d9e7a5206566ae9d385f'`.
  - App: a generated key matches `/^kol_[A-Za-z0-9_-]{43}$/`, `prefix === key.slice(0, 12)`, `hash === await hashAgentKey(key)`, two calls differ.
  - App: `setupSnippets('https://x.supabase.co/functions/v1/mcp', 'kol_K')`:
    - `claudeCode === 'claude mcp add --transport http kolumn https://x.supabase.co/functions/v1/mcp --header "Authorization: Bearer kol_K"'`
    - `codex` is the TOML block `[mcp_servers.kolumn]` / `url = "https://x.supabase.co/functions/v1/mcp"` / `bearer_token_env_var = "KOLUMN_KEY"`, followed by a line `export KOLUMN_KEY=kol_K` (Codex reads the token from that variable).
    - `instruction === 'Track this work in Kolumn: start a session, plan cards, keep them updated, and flag any card that needs me.'`
  - Function: `bearerKey` returns null for no header, `Basic …`, `Bearer abc`, and the key for a well-formed one.
  - Before writing the `codex` expectation, check the key names (`url`, `bearer_token_env_var`) against Codex's current MCP config docs on the web; if they differ, use the documented ones and note it in the commit.
- [ ] **Step 2: Run** `npx vitest run agentKeys` and `deno test supabase/functions/mcp/auth.test.ts` → FAIL.
- [ ] **Step 3: Implement** with Web Crypto (`crypto.getRandomValues`, `crypto.subtle.digest('SHA-256')`) on both sides.
- [ ] **Step 4: Run both → PASS. Commit** `feat(agents): key format, hashing and setup snippets`.

### Task 3: MCP protocol layer

**Files:**
- Create: `supabase/functions/mcp/protocol.ts`, `supabase/functions/mcp/protocol.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `type ToolDef = { name: string, description: string, inputSchema: object }`; `type CallTool = (name: string, args: unknown) => Promise<{ text: string, isError?: boolean }>`; `handleRpc(msg: unknown, tools: ToolDef[], call: CallTool): Promise<object | null>` (null = notification, reply HTTP 202 with no body); `SERVER_INFO = { name: 'kolumn', version: '1.0.0' }`; `SUPPORTED_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26']`.

- [ ] **Step 1: Write the failing tests** (`protocol.test.ts`):
  - `initialize` with `params.protocolVersion: '2025-06-18'` → result `protocolVersion '2025-06-18'`, `capabilities: { tools: {} }`, `serverInfo: SERVER_INFO`, plus `instructions` (one sentence telling the agent to call `start_session` when asked to track work in Kolumn). An unknown version → the first of `SUPPORTED_VERSIONS`.
  - `notifications/initialized` (no `id`) → `null`.
  - `ping` → `{ jsonrpc: '2.0', id, result: {} }`.
  - `tools/list` → `result.tools` equals the passed `ToolDef[]`.
  - `tools/call` → `result.content = [{ type: 'text', text }]` and `isError` copied from `call`'s answer; `call` throwing → `isError: true` with text `'Something went wrong in Kolumn. Try again.'` (no stack).
  - Unknown method → error `-32601`; a non-object / missing `jsonrpc` → error `-32600`; `tools/call` without `params.name` → `-32602`.
- [ ] **Step 2: Run** `deno test supabase/functions/mcp/protocol.test.ts` → FAIL.
- [ ] **Step 3: Implement `handleRpc`.** Single messages only (no batches, per 2025-06-18).
- [ ] **Step 4: Run → PASS. Commit** `feat(agents): MCP JSON-RPC layer`.

### Task 4: The six tools

**Files:**
- Create: `supabase/functions/mcp/tools.ts` (the `ToolDef[]` with JSON Schemas, descriptions written for an agent reader)
- Create: `supabase/functions/mcp/validate.ts` + test — argument checks per tool, pure
- Create: `supabase/functions/mcp/cardOps.ts` + test — pure decisions for `update_card`
- Create: `supabase/functions/mcp/guard.ts` + test — ownership checks over fetched rows, pure
- Create: `supabase/functions/mcp/handlers.ts` — the DB calls, thin (proved by Task 5's smoke run)

**Interfaces:**
- Consumes: `ToolDef`, `CallTool` (Task 3); Task 1's tables and functions.
- Produces: `TOOLS: ToolDef[]`; `makeCallTool(admin: SupabaseClient, ctx: { userId: string, keyId: string }): CallTool`.
- Tool contracts (spec "Tools"; every result is JSON text the agent can read):
  - `start_session({ title, tool?, project?: { name } | { id }, boards: [{ name }] })` → `{ session_id, project_id?, boards: [{ id, name, columns: { todo, doing, done } }] }`. 1–10 boards. `project.id` must be a project the user owns (else "Not found"); `project.name` creates one (owner = user). Boards are personal (`workspace_id` null), `owner_id` = user, `agent_session_id` set, three role-stamped columns.
  - `list_projects()` → `[{ id, name }]` of the user's non-archived projects.
  - `plan_cards({ session_id, board_id, cards: [{ title, description?, checklist?: string[], assignee? }] })` → `[{ id, title }]`. 1–50 cards, appended to the board's `todo` column in order; numbers from `agent_next_task_numbers`; `assignee` written to `assignees: [assignee]` (the DB trigger fills `assignee_refs`); one `card_activity` row `created` per card.
  - `update_card({ card_id, column?, note?, needs_you?, checklist?, add_checklist?, title?, description? })` → the card's new `{ id, column, note, needs_you, checklist }`.
  - `set_status({ session_id, status: 'working' | 'waiting' | 'done', now_doing?, question? })` → `{ status, waiting }`. `waiting` requires `question` (stored as `waiting_for`); `working` clears `waiting_for`; `done` clears it, sets `ended_at`.
  - `get_session({ session_id })` → `{ title, status, waiting, boards: [{ id, name, columns: [{ role, cards: [{ id, title, note, needs_you, checklist }] }] }] }`.
  - Every call that names a session or one of its boards/cards sets `agent_sessions.updated_at = now()` and, unless it is `set_status('done')`, `status = 'working'` when it was `done` or `stopped` (the agent is alive again).
- Limits (Review Focus 5): title ≤ 200, board name ≤ 100, description ≤ 10000, note ≤ 280, needs_you / question ≤ 1000, checklist ≤ 50 items of ≤ 200 chars, cards per call ≤ 50, boards ≤ 10.

- [ ] **Step 1: Write the failing tests.**
  - `validate.test.ts`: each limit above rejects one over with `{ ok: false, message }` naming the field (e.g. `'cards: at most 50 per call'`, `'note: at most 280 characters'`); `checklist: 'x'` → `'checklist: must be a list of strings'`; `set_status` `waiting` without `question` → `'question: required when status is waiting'`; valid input → `{ ok: true, value }` with strings trimmed.
  - `cardOps.test.ts` — `planCardUpdate(card, columnsOfBoard, args)` returns the DB patch and activity rows:
    - `column: 'done'` → `column_id` of the `done` role, `completed: true`, `agent_note: null`, activity `moved` with detail = that column's current title (works after a rename).
    - `column: 'todo'` from done → `completed: false`, `agent_note: null`.
    - `note` while the card stays in `doing` → `agent_note` set; `note` with a move to `done` → `agent_note: null`.
    - `needs_you: 'Which API?'` → `agent_needs_you` set and the column unchanged; `needs_you: null` → cleared; a move never touches `agent_needs_you`.
    - `add_checklist: ['a']` appends `{ text: 'a', done: false }` with activity `checklist_added`; `checklist` with an item newly `done` → activity `checklist_completed` (detail = its text).
    - role column missing → `{ error: 'The Done column was removed' }`.
  - `guard.test.ts` — `canWriteBoard(board, sessionsOfUser)`: board with `agent_session_id` in the user's sessions and `archived_at` null → `ok`; archived → `'That board was archived in Kolumn'`; no `agent_session_id`, another user's session, or `undefined` → `'Not found'`. `canUseProject(project, userId)`: owner → ok; else `'Not found'`.
- [ ] **Step 2: Run** `deno test supabase/functions/mcp/` → FAIL.
- [ ] **Step 3: Implement** `validate.ts`, `cardOps.ts`, `guard.ts`, then `tools.ts` and `handlers.ts`. Handlers load rows with the service-role client always filtered by `owner_id`/`user_id = ctx.userId`, run the guard, apply the pure decision, write, insert `card_activity` (`user_id` = user, `actor_name` = the session's tool label: `Claude Code`, `Codex`, `ChatGPT`, `Agent`). Errors go back as `{ text, isError: true }`.
- [ ] **Step 4: Run → PASS. Commit** `feat(agents): MCP tools for sessions, cards and status`.

### Task 5: Wire, deploy, smoke

**Files:**
- Create: `supabase/functions/mcp/index.ts`
- Modify: `supabase/config.toml` (add `[functions.mcp]` with `verify_jwt = false`)
- Create: `scripts/mcp-smoke.mjs`

**Interfaces:**
- Consumes: `bearerKey`, `hashAgentKey` (Task 2), `handleRpc` (Task 3), `TOOLS`, `makeCallTool` (Task 4), `agent_use_key` (Task 1).
- Produces: the live endpoint `POST /functions/v1/mcp`.

- [ ] **Step 1: Implement `index.ts`:** `OPTIONS` → CORS; `GET`/`DELETE` → 405 (no SSE stream offered); `POST` → `bearerKey` → `agent_use_key(hash)`; no row → 401 + `WWW-Authenticate: Bearer realm="kolumn"`; `limited` → 429 + `Retry-After: 60`; else parse the body (bad JSON → JSON-RPC `-32700`), `handleRpc`, reply `application/json` (or 202 for `null`). `deno check supabase/functions/mcp/index.ts` passes.
- [ ] **Step 2: Deploy** with the Supabase MCP `deploy_edge_function` (`mcp`, `verify_jwt: false`).
- [ ] **Step 3: Write `scripts/mcp-smoke.mjs <url> <key>`:** runs `initialize`, `tools/list` (expects the 6 names), `start_session` (one board), `plan_cards` (2 cards), `update_card` (first → `doing` with a note, then `needs_you`), `get_session`, `set_status('done')`, and the bad paths: a random card id → `isError` "Not found"; a bad key → 401. Prints PASS/FAIL per check, exits non-zero on any FAIL.
- [ ] **Step 4: Run it** against the deployed URL with a key made for a throwaway `verify-<timestamp>@example.com` user (the `verify` skill's recipe; insert the key row with that user's token through REST, as the app will). Expected: every check PASS. Then confirm in SQL that the session's `needs_you_count` was 1 after the flag.
- [ ] **Step 5: Commit** `feat(agents): deploy the MCP endpoint, add a smoke script`.

### Task 6: App data

**Files:**
- Create: `src/store/agentStore.js`, `src/store/agentSessions.js` (pure), `src/__tests__/agentSessions.test.js`, `src/__tests__/agentStore.test.js`
- Modify: `src/store/boardStore/helpers.js` (`mergeBoardChange`), `src/store/boardStore/slices/realtimeSlice.js`, `src/__tests__/boardArchive.test.js`
- Modify: `src/store/authStore.js` (or wherever sign-out resets stores) to reset `agentStore`

**Interfaces:**
- Consumes: `generateAgentKey` (Task 2); Task 1's tables.
- Produces:
  - `useAgentStore`: `{ sessions: { [id]: Session }, keys: { [id]: Key }, loaded, fetchSessions(), fetchKeys(), subscribe(): () => void, createKey(name): Promise<string | null>` (the full key, once), `revokeKey(id)`, `markStopped(id)`, `stopStale(now)`, `dismissNeedsYou(cardId)`, `reset()` }. Optimistic with rollback + `showToast.error`, like `projectsStore`.
  - `agentSessions.js`: `sessionBoards(session, boards)`; `visibleSessions(sessions, boards)` (has ≥ 1 active board); `sessionState(session, now)` → `'waiting' | 'working' | 'quiet' | 'done' | 'stopped'` (`waiting` wins; `quiet` = working with `updated_at` ≥ 10 min old); `groupSessions(list, now)` → `[{ key: 'waiting' | 'active' | 'finished', label: 'Needs you' | 'Working' | 'Finished', items }]` without empty groups, newest first; `needsYouTotal(list)` = Σ `needs_you_count` + count of `waiting_for`; `sessionHref(session, boards)` → `/projects/<id>` when it has > 1 board and a project, else `/boards?board=<first board id>`; `TOOL_LABEL = { 'claude-code': 'Claude Code', codex: 'Codex', chatgpt: 'ChatGPT', other: 'Agent' }`.

- [ ] **Step 1: Write the failing tests** for every `agentSessions.js` function (including: a session whose boards are all archived is hidden; `needs_you_count: 2` + `waiting_for` set → total 3; quiet at exactly 10 min). `agentStore.test.js` (mocked supabase like `boardArchive.test.js`): `createKey` inserts `{ name, prefix, secret_hash }` and never the key itself, returns the key; `markStopped` rolls back on error; `stopStale` updates only `working` sessions older than 24 h.
- [ ] **Step 2: Add to `boardArchive.test.js`:** `mergeBoardChange` of a board id not in `boards` or `archivedBoards` returns `added: true`; the realtime handler calls `fetchBoards()` for an added board (so a session board created by an agent arrives with its columns).
- [ ] **Step 3: Run** `npx vitest run agentSessions agentStore boardArchive` → FAIL.
- [ ] **Step 4: Implement.** `subscribe()` listens to `agent_sessions` (`postgres_changes`, `user_id=eq.<uid>`), started from `AppLayout` next to the board subscriptions and torn down with them.
- [ ] **Step 5: Run → PASS. Commit** `feat(agents): session and key store, new boards arrive over realtime`.

### Task 7: The look — owner pick (checkpoint)

**Files:**
- Create (temporary): `src/pages/sandbox/AgentsLookSandbox.jsx` + a dev-only `/sandbox/agents-look` route
- Modify: `DESIGN.md`

- [ ] **Step 1: Build the comparison page** in both themes, using the real `CardVisual`, `ChatRow` and `Badge`:
  - The "needs you" card, three options, all honey (`--text-warning` / `--notice-warn-text`, DESIGN.md's warning colour): **A** the composer-mark ring (2px inset outline) in honey + the question as a footnote line in honey with a `Hand` icon; **B** no ring, a honey `--fill` band at the card's top holding the question; **C** neutral card, the question in an `InlineNotice variant="warn"`-style block inside the card. Each with a dismiss control (`X`, `Tooltip` "Dismiss").
  - The card's "now doing" line: footnote, `--text-secondary`, under the title, on a card that also wears the composer's existing `working` mark (spec "On the board"), next to a needs-you card so the two read apart.
  - An Agents page row in each state (needs you, working, quiet, done) and the board header badge (`Claude Code · Working · 2 need you`).
- [ ] **Step 2: Screenshot it (light + dark), send to the owner, stop and wait for the pick.** This is the plan's one owner checkpoint.
- [ ] **Step 3: Record the picks in DESIGN.md** (a "decided" bullet per piece), delete the sandbox page and route, commit `docs(design): agent session looks`.

### Task 8: Cards and the board header

**Files:**
- Modify: `src/components/board/CardVisual.jsx`, `src/components/board/BoardSelector.jsx` (board header), `src/__tests__/` (new `CardAgent.test.jsx`)

**Interfaces:**
- Consumes: Task 7's picks; `dismissNeedsYou`, `TOOL_LABEL`, `sessionState` (Task 6).

- [ ] **Step 1: Write the failing tests:** a card with `agent_note: 'Editing Hero.jsx'` shows that text; a card with `agent_needs_you: 'Which API?'` shows the question in any column and has a "Dismiss" button that calls `dismissNeedsYou(card.id)`; the card's accessible name gains `, needs you`; a card in a session board's `doing`-role column shows `MARK_CLASSES.working` (the composer's working mark) and one in `todo`/`done` doesn't; a board with `agent_session_id` shows the header badge with the tool label, state and `2 need you` from `needs_you_count`; a board without it shows nothing new.
- [ ] **Step 2: Run** `npx vitest run CardAgent` → FAIL.
- [ ] **Step 3: Implement** to Task 7's recorded look. The dismiss control is reachable by touch (always visible, it is the flag's own control).
- [ ] **Step 4: Run → PASS; run** `npx vitest run designSystem paletteUsage iconRules cnThemeSync` → PASS. **Commit** `feat(agents): needs-you flag and now-doing line on cards`.

### Task 9: Agents page, nav, connect dialog, keys

**Files:**
- Create: `src/pages/AgentsPage.jsx`, `src/components/agents/ConnectAgentDialog.jsx`, `src/components/settings/AgentKeysList.jsx`, tests `AgentsPage.test.jsx`, `ConnectAgentDialog.test.jsx`, `AgentKeysList.test.jsx`
- Modify: `src/App.jsx` (`/agents` route; `/build` → `<Navigate to="/agents" replace />`), `src/components/layout/SidebarNav.jsx`, `src/components/settings/AccountSection.jsx`
- Delete: `src/pages/BuilderPage.jsx` (and its test, if any)

**Interfaces:**
- Consumes: everything from Task 6; `setupSnippets`, `mcpUrl` (Task 2); Task 7's row look.

- [ ] **Step 1: Write the failing tests.**
  - Nav: the row reads `Agents` (icon `Robot`), links to `/agents`, is never dimmed for a free profile, and shows `<Badge>3</Badge>` when `needsYouTotal` is 3 (no badge at 0).
  - Page: header `Agents` with a primary `Connect an agent` button; sessions grouped `Needs you` / `Working` / `Finished` using `ChatRow` (title = session title; detail = `TOOL_LABEL · <waiting_for or now_doing or "Quiet for 14 min" or "Done 2h ago"> · <project/board name>`); a row links to `sessionHref`; its ⋯ menu has `Mark as stopped` (hidden for done/stopped); mount calls `stopStale(Date.now())`; empty state (title `Watch your agents work`, body `Connect Claude Code or Codex, then ask it to track its work in Kolumn.`, action `Connect an agent`, `klay="blueprint"` as Builder had).
  - Dialog: name field (`Input variant="large"`, default `My agent`) → `Create key` → shows the key once and three `CodeBlock`s from `setupSnippets(mcpUrl(...), key)` with copy buttons, an `InlineNotice` "Copy this key now. You won't see it again.", and `Done`; closing and reopening never shows the key again.
  - Keys (Settings → Account, a section `Agent keys` after Sessions, built like `SessionsList`): name, `prefix…`, last used (`Never` when null); ⋯ → `Revoke` (destructive) removes the row after the server confirms.
  - `/build` redirects to `/agents`.
- [ ] **Step 2: Run** `npx vitest run AgentsPage ConnectAgentDialog AgentKeysList SidebarNav` → FAIL.
- [ ] **Step 3: Implement.** Reuse `ChatRow`, `Menu`, `Modal`, `CodeBlock`, `InlineNotice`, `EmptyState`, `Badge` — no hand-rolled equivalents.
- [ ] **Step 4: Run → PASS; full suite** `npm run test`, `npm run lint` (no new errors), `npm run build` → PASS. **Commit** `feat(agents): Agents page, connect dialog and key list`.

### Task 10: End to end, review, docs

**Files:**
- Modify: `CLAUDE.md` (Subsystems: "Agent sessions" — the function, tables, watch-only, the address note; Database: the new objects), `DESIGN.md` (anything the review records)

- [ ] **Step 1: Run the app** (`verify` skill) as a throwaway user: create a key in the dialog, run `node scripts/mcp-smoke.mjs <url> <that key>`, and watch, in light and dark, the session appear on Agents under Working, the board fill with cards, the card move with its "now doing" line, the flag turn the row to Needs you and the nav badge to 1, Dismiss clear it, `Mark as stopped`, archiving the board hide the session. Screenshot each.
- [ ] **Step 2: Run the `design-review` skill** on the branch; fix INVISIBLE findings, bring VISIBLE / OWNER-CALL ones to the owner as images.
- [ ] **Step 3: Update CLAUDE.md, commit** `docs: agent sessions in CLAUDE.md`.
- [ ] **Step 4: Report to the owner** with the screenshots and the one command to connect their own Claude Code; offer the merge into `development` (theirs to decide).
