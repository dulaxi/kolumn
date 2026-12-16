# Agent card, card detail and session view Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Session-board cards show the agent's work at a glance (kind icon, outline labels, time/tests/blocked/steps chips, wave line, outcome, receipt, review and failed rings); clicking one shows its timeline; the board badge opens a session panel; the Agents page expands rows that need attention.

**Architecture:** New nullable `cards` / `agent_sessions` columns carry each fact; a DB trigger keeps card timing; the `mcp` edge function accepts the new optional arguments and logs structured `card_activity` rows. The app reads those fields through small pure helpers (`agentCard.js`, `agentSessions.js`) and renders them in the existing card, card dialog, `BoardPanel` shell and `ChatRow`.

**Tech Stack:** Supabase Postgres (migration + triggers), Deno edge function (`deno test`), React 19 + Zustand, Vitest, Tailwind v4 tokens.

**Spec:** `docs/superpowers/specs/2026-12-16-agent-card-design.md` (extends `docs/superpowers/specs/2026-12-15-agent-sessions-design.md`). Visual reference: dev-only `/sandbox/agent-cards` (`src/pages/sandbox/AgentCardsSandbox.jsx`) — sections B2, States (S2, S4 red, S5), Card detail DV2, Session view SV2/SV3. Copy its markup where this plan says so; never import from it.

## Global Constraints

- Branch `feat/agent-sessions` in `.claude/worktrees/agent-sessions`. **Never merge or push.**
- **Owner checkpoint before Task 1 Step 4 (apply migration) and Task 4 Step 5 (deploy function):** both touch the shared Supabase project; ask, wait for a yes.
- Every change applies only to cards on a board with `agent_session_id` set. Non-agent cards render exactly as today: `npm run visual` must stay unchanged.
- Every new MCP argument is optional; an agent using today's tools keeps working.
- Watch-only: no control on any surface reaches the agent.
- DESIGN.md governs: tokens only, no raw hex; Phosphor icons only, 16 in rows, 20 in buttons/menu rows; primitives from `src/components/ui/` first.
- Kind set (exact): `code` Code, `bug` Bug, `design` PaintBrush, `tests` TestTube, `docs` FileText, `research` MagnifyingGlass, `config` Wrench, `deploy` RocketLaunch.
- Red failed ring: `outline-2 outline-[var(--text-danger)] -outline-offset-2` (needs-you geometry). Red wins over honey; the question line still shows.
- Wave: `.agent-wave` = `.btn-wave` with rest opacity 0.75, in ink; added to **both** reduced-motion selector lists in `src/index.css`.
- Outcome on Done in `--text-primary`; receipt mono `--text-secondary`, `+N` in `text-[var(--accent-lime-text)]`, `−N` secondary.
- Commits: conventional with scope; end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Run `design-review` (`.claude/skills/design-review/`) before calling the work done.

## Review Focus

1. A card with only some agent fields (e.g. tests but no files, estimate but no kind) — shows exactly the parts that have values, no empty chips, no "0 files".
2. A card moved Done → doing → Done by you and by the agent — time counts only the stays in doing; the live clock never runs on a non-live card.
3. An old agent (today's tool arguments only) and an old card (all new columns null) — render as today's agent card minus the dropped blue outline/fade/assignee.
4. A session paused with no `resumes_at`, or past `resumes_at` — shows Paused for 24h, then Quiet counted from `resumes_at`; never stuck "Paused" forever.
5. Labels sent twice with different case or a path like `src/Pricing` — one board label per text (case-insensitive match), path shown as typed and gray.

Each line has a test in its owning task (marked **[RF n]**).

---

### Task 1: Database — agent card columns, session states, timing trigger

**Files:**
- Create: `supabase/migrations/2026-12-16-agent-card.sql`
- Modify: `supabase/schema.sql` (same objects, in the agent-sessions section)
- Test: `supabase/tests/agent-card.sql` (a self-checking script run inside `begin … rollback`)

**Interfaces:**
- Produces columns on `cards`: `agent_kind text` (check in the kind set), `agent_estimate_min int` (check ≥ 1 and ≤ 10080), `agent_doing_since timestamptz`, `agent_work_seconds int not null default 0`, `agent_tests jsonb`, `agent_files jsonb`, `agent_links jsonb`, `agent_outcome text` (≤ 1000), `agent_blocked text` (≤ 280), `agent_failed text` (≤ 1000), `agent_needs_you_kind text not null default 'question'` (check in `question`,`review`).
- Produces on `agent_sessions`: status check widened to `('working','done','stopped','paused','error')`; `resumes_at timestamptz`, `status_reason text` (≤ 280), `current_card_id uuid references cards(id) on delete set null`, `failed_count int not null default 0`.
- Produces trigger `agent_card_timing` (`BEFORE UPDATE OF column_id ON cards`), function `public.agent_card_timing()`, `security definer`, revoked from public/anon/authenticated.
- Extends `public.agent_recount_needs_you()` (latest body in `2026-12-15-agent-sessions-recount-lock.sql`) to also recount `failed_count` = cards with `agent_failed is not null`, and adds `agent_failed` to the card-update trigger's `OF` column list.

- [ ] **Step 1: Write the check script** `supabase/tests/agent-card.sql`: in one transaction, create a throwaway session board with three role columns and a card, then assert with `do $$ … assert … $$`:
  - move card to doing → `agent_doing_since` not null, `agent_work_seconds = 0`;
  - set `agent_doing_since = now() - interval '90 seconds'`, move to done → `agent_doing_since` null, `agent_work_seconds between 89 and 92`;
  - move back to doing then done again after setting since to −30 s → `agent_work_seconds` between 119 and 123 **[RF 2]**;
  - a card on a non-session board moved to another column → both fields unchanged (null / 0);
  - set `agent_failed = 'x'` → the session's `failed_count = 1`; clear → 0;
  - `insert … agent_kind 'banana'` fails the check; `status 'paused'` accepted.
  End with `rollback`.
- [ ] **Step 2: Write the migration** in `2026-12-16-agent-card.sql` with the columns, checks, the widened status check (drop and re-add the named constraint), `agent_card_timing()` (on entering the board's `doing`-role column: set `agent_doing_since = now()`; on leaving it: add `extract(epoch from now() - old.agent_doing_since)::int` to `agent_work_seconds`, set since null; only when `boards.agent_session_id` is not null), and the recount extension. Mirror into `schema.sql`.
- [ ] **Step 3: Static check:** `npx vitest run schemaSync` (if present) or `grep -c agent_card_timing supabase/schema.sql` → ≥ 1.
- [ ] **Step 4 (owner checkpoint): Apply** with the Supabase MCP `apply_migration` (name `agent_card`), then run the check script through `execute_sql`. Expected: no assertion error, ends rolled back. Run `get_advisors` (security) and confirm no new warnings on the new function.
- [ ] **Step 5: Commit** `feat(agents): card agent fields, session paused/error, timing trigger`.

### Task 2: MCP — validate the new arguments

**Files:**
- Modify: `supabase/functions/mcp/validate.ts`
- Test: `supabase/functions/mcp/validate.test.ts`

**Interfaces:**
- Produces types: `Kind = "code"|"bug"|"design"|"tests"|"docs"|"research"|"config"|"deploy"`; `Tests = { passed: number; failed: number; failing: string[] }`; `FileChange = { path: string; added: number; removed: number }`; `Links = { pr?: { number: number; url?: string; state?: "open"|"merged"|"closed" }; commit?: { sha: string; url?: string; at?: string } }`.
- `PlanCardsArgs.cards[]` gains `kind?: Kind`, `labels?: string[]`, `estimate_min?: number`.
- `UpdateCardArgs` gains `kind?`, `labels?: string[]`, `estimate_min?: number | null`, `tests?: Tests | null`, `files?: FileChange[] | null`, `links?: Links | null`, `outcome?: string | null`, `blocked?: string | null`, `failed?: string | null`, `needs_you_kind?: "question"|"review"`.
- `SetStatusArgs.status` gains `"paused" | "error"`; adds `resumes_at?: string` (ISO, must parse, ≤ 7 days ahead) and `reason?: string` (required for `error`).
- `LIMITS` adds: `labels: 4`, `label: 64`, `files: 100`, `path: 300`, `failingNames: 20`, `outcome: 1000`, `blocked: 280`, `failed: 1000`, `reason: 280`, `estimateMax: 10080`.

- [ ] **Step 1: Failing tests** in `validate.test.ts`:
  - `validateUpdateCard({ card_id, kind: "banana" })` → `{ ok: false, message: /kind/ }`;
  - `validateUpdateCard({ card_id, tests: { passed: 10, failed: 2, failing: ["yearly toggle"] } })` → ok, value echoes;
  - `files` with 101 items → message mentions `100`; `added: -1` → not ok;
  - `labels: ["a","b","c","d","e"]` → message mentions `4`;
  - `tests: null`, `files: null`, `failed: null` → ok and the value is `null` (clears);
  - `validateSetStatus({ session_id, status: "error" })` → not ok, message `reason`;
  - `validateSetStatus({ session_id, status: "paused", resumes_at: "<now + 8 days>" })` → not ok;
  - `validatePlanCards` with `estimate_min: 0` → not ok;
  - an object with none of the new fields validates exactly as before **[RF 3]**.
- [ ] **Step 2:** `deno test supabase/functions/mcp/validate.test.ts` → FAIL.
- [ ] **Step 3: Implement** the readers with the existing `run`/`bad`/`clearable` helpers; error messages name the field and the limit as the file already does.
- [ ] **Step 4:** same command → PASS; `deno test supabase/functions/mcp/` → all PASS.
- [ ] **Step 5: Commit** `feat(agents): validate agent card fields`.

### Task 3: MCP — card update plan and session status

**Files:**
- Modify: `supabase/functions/mcp/cardOps.ts`
- Test: `supabase/functions/mcp/cardOps.test.ts`

**Interfaces:**
- Consumes: Task 2 types.
- Produces: `KIND_ICON: Record<Kind, string>` (Phosphor names from Global Constraints); `planCardUpdate(card, columns, args, makeId)` unchanged signature, now also patching `agent_kind` + `icon`, `agent_estimate_min`, `agent_tests`, `agent_files`, `agent_links`, `agent_outcome`, `agent_blocked`, `agent_failed`, `agent_needs_you_kind`, and clearing `agent_failed` when `column: "doing"` moves the card into doing (unless `failed` is also given); `cardView` adds `kind, estimate_min, tests, files, links, outcome, blocked, failed, needs_you_kind, labels` (labels passed in by the caller); `statusPatch` handles `paused` → `{ status: "paused", resumes_at: args.resumes_at ?? null, status_reason: args.reason ?? null, updated_at }` and `error` → `{ status: "error", status_reason: args.reason, resumes_at: null, updated_at }`; `working`/`waiting`/`done` also null `resumes_at` and `status_reason`; `touchPatch` treats `paused`/`error` like `working` (no revive).
- Produces activity actions (fixed set, `meta` carries values): `started` (first move into doing; meta `{ steps }`), `note` (meta `{ text }`), `files` (meta `{ new_paths: string[], added, removed }` — only paths not in the previous list), `tests` (meta `{ passed, failed, failing }`), `asked` (meta `{ text, kind }`), `failed` (meta `{ reason }`), `moved` (existing), `outcome` (meta `{ text }`), plus the existing checklist/rename/description actions.

- [ ] **Step 1: Failing tests** in `cardOps.test.ts`:
  - `kind: "design"` → patch `{ agent_kind: "design", icon: "PaintBrush" }`;
  - `files` twice where the second adds one path → second activity is `{ action: "files", meta: { new_paths: ["src/b.ts"], … } }`;
  - card with `agent_failed` set, `column: "doing"` → patch `agent_failed: null`; with `failed: "again"` too → `"again"`;
  - `needs_you: "Check the tone", needs_you_kind: "review"` → both patched, activity `asked` with kind `review`;
  - first move into doing logs `started` with `steps` = checklist length; a second move into doing does not;
  - `statusPatch({ status: "paused" }, now)` → `resumes_at: null, status_reason: null, status: "paused"`;
  - `touchPatch({ status: "paused" }, now)` → `{ updated_at: now }` only.
- [ ] **Step 2:** `deno test supabase/functions/mcp/cardOps.test.ts` → FAIL.
- [ ] **Step 3: Implement.** "First move into doing" = the card has `agent_work_seconds === 0` and `agent_doing_since == null` (add both to `CardRow` and `CARD_FIELDS`).
- [ ] **Step 4:** PASS; whole `deno test supabase/functions/mcp/` PASS.
- [ ] **Step 5: Commit** `feat(agents): plan agent card fields and paused/error status`.

### Task 4: MCP — handlers, labels, current card, tool descriptions, deploy

**Files:**
- Modify: `supabase/functions/mcp/handlers.ts`, `supabase/functions/mcp/tools.ts`
- Create: `supabase/functions/mcp/labels.ts`, `supabase/functions/mcp/labels.test.ts`
- Test: `supabase/functions/mcp/handlers.test.ts`

**Interfaces:**
- Produces `labels.ts`: `isPathLabel(text: string): boolean` (contains `/` or `.`); `labelColor(text: string): LabelColor` (stable hash over the 8 non-light colours excluding `gray`; paths → `"gray"`); `syncCardLabels(admin, boardId, cardId, texts: string[]): Promise<string[]>` — finds board labels by `lower(text)` (not archived), inserts missing ones with `labelColor`, replaces the card's `card_labels`, never updates an existing label's colour; returns the texts as stored.
- `plan_cards` and `update_card` call `syncCardLabels` when `labels` is given; `update_card` sets `agent_sessions.current_card_id = card_id` in the same touch; `get_session`/`update_card` replies include the new `cardView` fields.
- `tools.ts`: schemas for every Task 2 field; descriptions tell the agent when to send them ("send `files` after each edit with every file changed on this card so far", "send `tests` after each test run", "`outcome` is one line for when the card is done", "`failed` when you stopped on this card because something broke", "`needs_you_kind: review` asks the user to check finished work", "`set_status` `paused` only when you knowingly stop until a time").

- [ ] **Step 1: Failing tests:** `labels.test.ts` — `isPathLabel("src/pricing") === true`, `isPathLabel("Frontend") === false`, `labelColor("Frontend") === labelColor("Frontend")`, `labelColor("src/x") === "gray"`; `syncCardLabels` with a fake admin holding `Frontend` (blue) and input `["frontend","src/Pricing"]` → inserts only `src/Pricing` as gray, keeps blue, returns `["Frontend","src/Pricing"]` **[RF 5]**. `handlers.test.ts` — `update_card` on card B sets the session's `current_card_id` to B; tools/list lists `kind` with the 8-value enum.
- [ ] **Step 2:** `deno test supabase/functions/mcp/` → FAIL.
- [ ] **Step 3: Implement.** Keep every write scoped by the existing guard (`canWriteCard`); labels only on the card's own board.
- [ ] **Step 4:** `deno test supabase/functions/mcp/` → PASS; `deno check supabase/functions/mcp/index.ts` → no errors.
- [ ] **Step 5 (owner checkpoint): Deploy** the `mcp` function (Supabase MCP `deploy_edge_function`, same files as the previous deploy), then call `tools/list` with a throwaway verify user's key and confirm `update_card.inputSchema.properties.kind.enum` has 8 values. Revoke that key afterwards.
- [ ] **Step 6: Commit** `feat(agents): labels, current card and new fields in the mcp tools`.

### Task 5: App — pure helpers for agent card and session state

**Files:**
- Create: `src/components/board/agentCard.js`
- Modify: `src/store/agentSessions.js`, `src/store/agentStore.js` (the 24 h auto-stop, `STALE_MS`, lines ~170–195)
- Test: `src/__tests__/agentCard.test.js`, `src/__tests__/agentSessions.test.js`, `src/__tests__/agentStore.test.js`

**Interfaces:**
- Produces `agentCard.js`:
  - `KIND_ICON` (same map as Task 3);
  - `agentSeconds(card, now = Date.now()): number` = `agent_work_seconds + (doing_since ? floor((now − doing_since)/1000) : 0)`;
  - `timeChip(card, role, live, now): null | { icon: 'Clock'|'Timer', text: string, mono: boolean }` — todo + estimate → `{ Clock, "~N min" }`; doing + live → `{ Timer, "mm:ss", mono: true }` (minutes may exceed 59: "72:05"); doing not live / done with seconds > 0 → `{ Timer, "N min" }` (round up, min 1); otherwise `null`;
  - `testsChip(card, role): null | { tone: 'pass'|'fail'|'none', text }` — failed > 0 → fail "N failing"; tests present → pass "P/T"; done + files non-empty + no tests → none "No tests"; else null;
  - `receipt(card): null | { files: number, added: number, removed: number, pr?: number, commit?: string }` — null when no files and no links;
  - `isPathLabel(text)` (same rule as Task 4);
  - `ringFor(card): 'failed' | 'needs-you' | null`.
- `agentSessions.js`: `sessionState` returns also `'paused'` (status paused and `now < (resumes_at ?? updated_at + 24h)`) and `'error'`; `'stopped'` still first; a paused session past its window falls through to the quiet/working rule measured from `max(updated_at, resumes_at)` **[RF 4]**; `groupOf` puts `paused` and `error` in `waiting`; new `failedTotal(list)`; new `lastAlive(session): number` = `max(updated_at, resumes_at ?? 0)` in ms.
- `agentStore` auto-stop: a session is stopped when `sessionState` is `'quiet'` and `now − lastAlive(session) > STALE_MS`, for stored status `working`, `paused` or `error` (the DB update's status filter widens to those three).

- [ ] **Step 1: Failing tests** with exact values:
  - `timeChip({ agent_estimate_min: 10 }, 'todo', false)` → `{ icon: 'Clock', text: '~10 min', mono: false }`;
  - `timeChip({ agent_work_seconds: 720, agent_doing_since: null }, 'doing', false)` → text `'12 min'`;
  - live with since = now − 724 s → `'12:04'`, mono true;
  - `timeChip({}, 'todo', false)` → `null` **[RF 1]**;
  - `testsChip({ agent_tests: { passed: 10, failed: 2, failing: [] } }, 'doing')` → `{ tone: 'fail', text: '2 failing' }`; all pass 12/12 → `'12/12'`; done with files and no tests → `'No tests'`; done with no files and no tests → `null`;
  - `receipt({ agent_files: [{path:'a',added:120,removed:34},{path:'b',added:0,removed:0},{path:'c',added:0,removed:0}], agent_links: { pr: { number: 42 } } })` → `{ files: 3, added: 120, removed: 34, pr: 42 }`; `receipt({})` → null;
  - `ringFor({ agent_failed: 'x', agent_needs_you: 'q' })` → `'failed'`;
  - `sessionState({ status: 'paused', resumes_at: now+1h, updated_at: now−2h })` → `'paused'`; resumes_at = now − 11 min → `'quiet'`; no resumes_at, updated 25 h ago → `'quiet'`; `{ status: 'error' }` → `'error'`; groups: paused/error under `waiting`;
  - `agentStore` auto-stop: a paused session with `resumes_at` 2 h ahead and `updated_at` 30 h ago is **not** stopped; a paused session with `resumes_at` 25 h ago is stopped.
- [ ] **Step 2:** `npx vitest run agentCard agentSessions agentStore` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(agents): agent card and session state helpers`.

### Task 6: Card face — B2 on session boards

**Files:**
- Modify: `src/components/board/CardVisual.jsx`, `src/components/board/Card.jsx`, `src/index.css`, `src/store/boardStore/slices/cardsSlice.js` (whitelist `agent_failed`, `agent_needs_you_kind` in `updateCard`)
- Test: `src/__tests__/CardAgent.test.jsx`

**Interfaces:**
- Consumes: Task 5 helpers.
- `CardVisual` new props: `agent` (boolean — the card is on a session board), `agentRole` (`'todo'|'doing'|'done'|null`), `agentLive` (boolean). Remove `agentDoing` (replace every use). When `agent` is false nothing below applies.
- When `agent`: labels render as `alt` regardless of `labelStyle`, path labels without `capitalize`; icon box from `KIND_ICON[card.agent_kind]` else `card.icon`; no assignee avatar; no `MARK_CLASSES.working`, no fade; chips row = time, tests, `Blocked` (with `Tooltip` = `agent_blocked`), steps, using `CARD_CHIP`; line = `agent_note` while doing (wave via `LetterWave tone="agent"` when `agentLive`, else plain secondary), `agent_outcome` in `--text-primary` when done (replaces the description), else description; receipt footer per sandbox B2; ring from `ringFor` (red classes above, honey as today); needs-you line icon `Eye` when `agent_needs_you_kind === 'review'`, else `Hand`; the dismiss X also shows on a failed card and calls `onDismissNeedsYou`.
- `LetterWave` gains tone `agent` → class `btn-wave agent-wave`; `.agent-wave` CSS moved from the sandbox into `src/index.css` beside `.btn-wave`, plus both reduced-motion lists.
- `Card.jsx`: `agent = !!agentSessionId`; `agentRole` from the column's `agent_role`; `agentLive = agentRole==='doing' && session.status==='working' && session.current_card_id===card.id`. Live clock: a `useNow(1000)` tick only when `agentLive`.

- [ ] **Step 1: Failing tests** in `CardAgent.test.jsx` (render `CardVisual` directly):
  - agent card with `agent_kind:'design'` renders the PaintBrush icon (by `data-icon` or test id the icon box exposes);
  - label `src/pricing` text is exactly `src/pricing` and has no `capitalize` class; `frontend` label has it;
  - no element with the assignee avatar test id; root has no `opacity-75`;
  - `agentRole='done'` with `agent_outcome` shows the outcome and not the description;
  - `agent_failed` set → root has `outline-[var(--text-danger)]`; with `agent_needs_you` too, the question line still renders;
  - `agent_needs_you_kind:'review'` → the line's icon is Eye;
  - `agentLive` → note is inside an element with class `agent-wave`; not live → no such element;
  - a non-agent card with the same data renders exactly as before (snapshot of today's output, taken before the change) **[RF 3]**.
- [ ] **Step 2:** `npx vitest run CardAgent` → FAIL.
- [ ] **Step 3: Implement**, copying chip and receipt markup from the sandbox's B2 section.
- [ ] **Step 4:** `npx vitest run CardAgent designSystem paletteUsage iconRules cnThemeSync` → PASS; `npm run visual` → no diff.
- [ ] **Step 5: Commit** `feat(board): agent card face (B2)`.

### Task 7: Dismiss and its activity row

**Files:**
- Modify: `src/store/agentStore.js`
- Test: `src/__tests__/agentStore.test.js`

**Interfaces:**
- `dismissNeedsYou(cardId)` → `updateCard(cardId, { agent_needs_you: null, agent_needs_you_kind: 'question', agent_failed: null })` then `logActivity(cardId, 'dismissed', <the dismissed text>, { kind: 'question'|'review'|'failed' })`.

- [ ] **Step 1: Failing test:** with a card carrying `agent_failed: 'build failed'`, `dismissNeedsYou(id)` calls `updateCard` with the three fields above and `logActivity` with `'dismissed'`, `'build failed'`, `{ kind: 'failed' }`.
- [ ] **Step 2:** `npx vitest run agentStore` → FAIL. **Step 3:** implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(agents): dismiss clears review and failed, logs it`.

### Task 8: Agent timeline and the card dialog (DV2)

**Files:**
- Create: `src/components/board/AgentTimeline.jsx`, `src/components/board/agentTimeline.js`
- Modify: `src/components/board/CardDetailPanel.jsx`
- Test: `src/__tests__/agentTimeline.test.js`, `src/__tests__/AgentTimeline.test.jsx`

**Interfaces:**
- `agentTimeline.js`: `timelineLine(row, { cardTitle? }): null | { icon: string, text: string, code?: string, tone?: 'warning'|'danger' }` for actions `started`, `note`, `files`, `tests`, `asked`, `dismissed`, `failed`, `moved`, `outcome`; unknown actions → null (skipped). Texts: `started` "Started · planned N steps"; `files` "Edited" + code = first new path's file name (+ " and N more"); `tests` fail → "Running tests — N failing (a, b)" tone danger, pass → "Tests passed · P/T"; `asked` → `Asked “…”` (kind review → "Asked you to check “…”"), tone warning; `dismissed` → "You dismissed the question"/"…the check"/"…the failure"; `failed` → "Stopped: …" tone danger; `moved` → "Moved to <column>"; `outcome` → "Done · <text>". With `cardTitle`, append " · <title>".
- `AgentTimeline({ rows, showCard?: boolean, onMore?: () => void })`: the DV2 markup (time `HH:mm` mono, 16px icon, connector line, `INLINE_CODE` for code), newest first, "Show more" as a ghost `Button size="sm"` when `onMore`.
- `CardDetailPanel`: when the card is on a session board, the body becomes two columns: left `AgentTimeline` (rows from `fetchCardActivity`, paging with `before`), right rail "Details" (`ListRow`s: Time via `agentSeconds`, Tests, Steps, Files `count · +a −r`, Agent = assignee name or tool label) and "Links" (PR number · state, commit sha · time), hidden sections when empty. Everything else in the dialog unchanged.

- [ ] **Step 1: Failing tests:** `timelineLine({ action:'tests', meta:{ passed:10, failed:2, failing:['yearly toggle','price format'] } })` → `{ text: 'Running tests — 2 failing (yearly toggle, price format)', tone: 'danger' }`; `files` with 3 new paths → code `Toggle.jsx`, text ends "and 2 more"; `{ action: 'xyz' }` → null; component renders rows newest first and calls `onMore` on "Show more".
- [ ] **Step 2:** `npx vitest run agentTimeline AgentTimeline` → FAIL. **Step 3:** implement. **Step 4:** PASS plus `npx vitest run cardDetailPanelSave` still PASS.
- [ ] **Step 5: Commit** `feat(board): agent card timeline in the card dialog`.

### Task 9: Badge and session panel (SV2)

**Files:**
- Create: `src/components/board/AgentSessionPanel.jsx`
- Modify: `src/components/board/AgentBoardBadge.jsx`, `src/pages/BoardsPage.jsx`, `src/store/agentStore.js` (add `fetchSessionActivity(sessionId, { before })` reading `card_activity` for the session's board ids, 50 per page, newest first)
- Test: `src/__tests__/AgentSessionPanel.test.jsx`, `src/__tests__/AgentBoardBadge.test.jsx` (create if absent)

**Interfaces:**
- Badge text: `Tool · State` with State from `sessionState` → Working / Quiet / Paused / Error / Done / Stopped / Waiting; then `· N need you` (existing) and `· N failed` (word span `text-[var(--text-danger)]`); the `Error` word also in `--text-danger`. Badge becomes a button (`aria-haspopup="dialog"`, `aria-expanded`) taking `onOpen`.
- `BoardsPage`: panel state becomes `'board' | 'session' | null` (the "Board details" toggle keeps its behaviour for `'board'`); badge `onOpen` toggles `'session'`.
- `AgentSessionPanel({ sessionId, onClose })` in `BoardPanel`'s shell (`PANEL_HEADER`, `PANEL_TITLE`, same width/position classes): status block (paused: `PauseCircle` "Paused · resumes h:mm a" + reason; error: `WarningCircle` danger "Error" + reason; else state word), facts `ListRow`s (Tool, Started, Time = sum of `agentSeconds` over session cards, Cards done x/y, Files count · +/−), **Needs you** (flagged cards: `Hand`/`Eye` warning; failed: `XCircle` danger; click opens the card dialog), **Activity** = `AgentTimeline showCard`, **Links** = latest PR/commit across cards. Subscribe to `card_activity` inserts for the session's boards while open.

- [ ] **Step 1: Failing tests:** badge with a paused session reads "Claude Code · Paused"; with `failed_count: 1` shows "· 1 failed" whose span has `text-[var(--text-danger)]`; clicking calls `onOpen`. Panel with one failed and one review card lists both under "Needs you" with XCircle/Eye; paused session shows "Paused · resumes 3:40 PM" for a fixed `resumes_at` (use the app's existing time formatter).
- [ ] **Step 2:** FAIL. **Step 3:** implement. **Step 4:** PASS; `npx vitest run BoardPanel` still PASS.
- [ ] **Step 5: Commit** `feat(agents): session panel from the board badge`.

### Task 10: Agents page expanded rows (SV3)

**Files:**
- Modify: `src/pages/AgentsPage.jsx`
- Test: `src/__tests__/AgentsPage.test.jsx`

**Interfaces:**
- A session whose state is `waiting`, `paused` or `error`, or with `failed_count > 0`, renders its `ChatRow` plus, beneath it inside a `Card variant="outline"` per sandbox SV3: status line (with resume time when paused), `Progress` "x of y cards done" (`aria-label="Cards done"`), the first flagged/failed card as a `ListRow` (opens the board with that card), last activity line (latest `card_activity` row via `timelineLine`). Other rows unchanged.

- [ ] **Step 1: Failing tests:** a paused session renders a progressbar named "Cards done" with value 2 of 4; a working session renders none.
- [ ] **Step 2:** FAIL. **Step 3:** implement (load each expanded session's card counts from the board store when its board is loaded, else from one `cards` count query per session). **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(agents): expanded rows for sessions that need attention`.

### Task 11: DESIGN.md, sandbox removal, review

**Files:**
- Modify: `DESIGN.md` (section "Agent sessions (2026-12-15)" → retitle "(2026-12-16)"; Motion section; Color meanings note), `src/App.jsx` (drop the `/sandbox/agent-cards` route)
- Delete: `src/pages/sandbox/AgentCardsSandbox.jsx`

- [ ] **Step 1: Record in DESIGN.md:** the B2 agent card (replacing the "Now doing line" bullet and its working mark), the red failed ring (owner 2026-12-16; departs from copper = failure on purpose), `Eye` needs-review, outline labels forced on session boards with paths as typed, `.agent-wave` (Motion), the badge states, the session panel and the expanded Agents row. Keep `/sandbox/agents-look`'s exception note as is.
- [ ] **Step 2: Delete** the agent-cards sandbox and its route; `grep -rn "AgentCardsSandbox\|agent-cards" src` → nothing.
- [ ] **Step 3: Checks:** `npm run test`, `npm run lint` (0 errors), `npm run build`, `npm run visual` (no diff), `deno test supabase/functions/mcp/`.
- [ ] **Step 4: design-review** skill over `git diff development...HEAD`; send now | after images of a real session board (seeded through the deployed function with a throwaway verify user) in light and dark; fix INVISIBLE findings; VISIBLE/OWNER-CALL wait for the owner.
- [ ] **Step 5: Commit** `docs(design): agent card, session panel and states` and stop — the branch stays unmerged.
