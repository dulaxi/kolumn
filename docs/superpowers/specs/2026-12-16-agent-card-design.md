# Agent card, card detail and session view — design

Status: draft for owner approval (2026-12-16). Extends
[2026-12-15-agent-sessions-design.md](2026-12-15-agent-sessions-design.md)
(step 1, built on `feat/agent-sessions`); everything there still holds
unless this doc replaces it. Every look below was picked by the owner from
images of the dev-only `/sandbox/agent-cards` page (commits de9a580 to
009b303); that page is the visual reference until this ships, then it is
deleted.

## Intent

A card on a session board should tell you as much as possible about the
agent's work on it at a glance: what kind of work it is, where in the code
it happens, how long it took or is taking, whether the tests pass, what
changed, and whether it needs you. It reuses the kanban card's own parts
(icon box, labels, chips, description, footer) with agent meaning instead
of due date, priority and assignee. Clicking the card shows what the agent
did on it, in order. Session-wide states (paused, error) live on the
board's badge and in a session panel, not on the cards.

Why: the owner runs several agents and wants to understand each one's work
from the board without opening the agent. A plain kanban card shows almost
none of what an agent knows.

## Goals

- An agent card shows, in this order (sandbox "B2"):
  1. **Icon box:** the kind of work (fixed set, below).
  2. **Title**, then **labels** in the outline style (coloured text and
     border, no fill — `labelStyle 'alt'`): an area ("Frontend") and/or a
     code path ("src/pricing"). A path keeps its own case; areas are
     capitalised as labels are today.
  3. **Chips row** (the card's existing `CARD_CHIP` markup):
     - **Time:** To do = clock + estimate ("~10 min"); In progress = timer
       + live `mm:ss` while it is the card being worked on, else minutes so
       far; Done = time taken ("8 min").
     - **Tests:** lime ✓ "12/12" when all pass; copper "2 failing" when
       any fail; on a Done card that changed files but ran none, a neutral
       `MinusCircle` "No tests".
     - **Blocked:** a "Blocked" chip; its reason in a `Tooltip`.
     - **Steps:** the existing checklist chip "n/m".
  4. **Line under the chips:**
     - In progress: the now-doing note ("Editing Hero.jsx"). On the card
       being worked on right now it plays the letter wave in ink, resting
       at 75% opacity (a sibling of `.btn-wave`); on other cards it is
       plain `--text-secondary`.
     - Done: the outcome ("Found 6 issues: …") in `--text-primary`, in
       the description's place.
     - Otherwise the card's description, as today.
  5. **Receipt footer** (mono, `--text-secondary`, a hairline above):
     file icon + "3 files · +120 −34" (+ in lime, − secondary) and, when
     known, the pull request "#42" or the commit "a1b2c3d" with their
     icons. Only on cards that changed files.
- **States on the card:**
  - **Needs you (question):** unchanged from today (honey ring, `Hand`
    line, dismiss X).
  - **Needs review:** the same honey ring and dismiss X, with an `Eye`
    icon and the agent's line ("Check the tone before I ship it?"). Used
    on Done cards; the card keeps its Done look (struck title, lime
    check).
  - **Failed / stopped:** a 2px inset ring in **red** (`--text-danger`,
    same geometry as the needs-you ring), no extra line on the card, in
    whatever column the card sits. The reason shows in the card detail
    and in the ring's accessible name. If a card is both failed and
    flagged, red wins the ring and the question line still shows.
- **No** assignee circle, **no** blue working outline and **no** 75% fade
  on agent cards (all three are dropped from the 2026-12-15 design). No
  status dot.
- **Card detail (sandbox "DV2"):** clicking an agent card opens the card
  dialog (`CardDetailPanel`'s shell, header and title) with:
  - main column **"What the agent did"**, newest first: time (mono),
    16px icon, one line — started (with the planned step count), each
    now-doing change, files edited (name in `INLINE_CODE`), test runs with
    their result and the failing tests' names, questions asked, when you
    dismissed one, failures, moved to Done;
  - a right rail **"Details"** (`ListRow`s): Time, Tests, Steps, Files
    (count · +/−), Agent (tool or sub-agent name); then **"Links"**: pull
    request (number · state) and latest commit (hash · time).
  - Read-only for the agent's fields; title, labels and the rest of the
    dialog behave as on any card.
- **Session view:**
  - **Board badge:** the existing `AgentBoardBadge` (`Tool · State · N
    need you`) gains the states Paused and Error and becomes a button that
    opens the session panel. *(My call: the word "Error" in
    `--text-danger`, matching the red ring; everything else stays
    neutral.)*
  - **Session panel (sandbox "SV2"):** a right panel in `BoardPanel`'s
    shell (`PANEL_HEADER` / `PANEL_TITLE`), title = the session's title:
    status block (icon + "Paused · resumes 3:40 pm" + one secondary line
    why), facts (Tool, Started, Time, Cards done x/y, Files count · +/−),
    **Needs you** (one `ListRow` per flagged card, opens it), **Activity**
    (the DV2 timeline across all the session's cards, each line naming
    its card), **Links**.
  - **Agents page (sandbox "SV3"):** a session row that is waiting,
    paused or in error expands under its `ChatRow` line: the status line
    (with resume time when paused), a `Progress` bar "2 of 4 cards done",
    the needs-you card as a `ListRow`, and the last activity. Other rows
    stay one line. *(My call: expand by state, not by click, so what
    needs attention is always open; clicking the title still opens the
    board.)*

## Non-goals

- Steering the agent from any of these surfaces (still watch-only): no
  Allow, Retry or Resume buttons.
- **Detecting a usage-limit pause on its own.** When an agent hits its
  usage limit it stops mid-step and cannot call Kolumn, so step 1 can only
  show "Paused" when the agent reports it before stopping (e.g. "paused
  until CI finishes"). Automatic detection needs the Claude Code hooks
  follow-up (non-goal in the 2026-12-15 design). Until then a silent stop
  shows as today's "Quiet for N min".
- A permission state (sandbox S1, not picked) and a pause line on the card
  (S3, not picked).
- Changing non-agent boards: every change here applies only to cards on a
  board with `agent_session_id` set.

## Anti-goals

- **Noise.** A card that shows every chip at once. Each part appears only
  when it has a value (no "0 files", no empty time chip).
- **Inventing facts.** Nothing is computed by guessing: time taken comes
  from recorded column moves, tests and files from what the agent sent.
  Missing data shows nothing, not a placeholder.
- **A card that looks live after the agent died.** The wave and live
  clock play only while the session is `working`, the card is in doing,
  and it is the card the agent touched last.

## Constraints

- DESIGN.md governs; tokens only; Phosphor icons (16 in rows); run
  `design-review` before merge, with before/after images of the real
  board in both themes.
- **DESIGN.md records, in the same change:**
  - the B2 card as the agent card's look (replacing "Now doing line" and
    its working mark in "Agent sessions (2026-12-15)");
  - the red failed ring (owner, 2026-12-16), noting it departs from
    "copper = failure" on purpose: on an agent card red means "stopped,
    look now";
  - `.agent-wave` (75% rest) as a Motion entry, added to **both**
    reduced-motion selector lists in `index.css`;
  - the needs-review `Eye` variant, the session panel and the expanded
    Agents row.
- Watch-only and the ownership rule (a key only touches session boards)
  hold for every new field.
- The MCP function stays backwards compatible: every new parameter is
  optional; an agent using today's tools keeps working and simply shows
  less.
- `card_activity` (exists; `meta jsonb`) is the timeline's source. The
  function already writes rows for its updates; new fields add rows, they
  do not need a new table.

## Approaches considered (for the data)

1. **New nullable columns on `cards` + richer `card_activity` rows.**
   Each card fact is a column the card reads directly; history lives in
   the activity log. Fast to render, easy to guard by RLS as today.
   **Picked.**
2. **One `agent_meta jsonb` column on `cards`.** Fewer migrations, but no
   per-field checks, and every reader must know the blob's shape.
3. **Derive everything from `card_activity`.** No new columns, but every
   card on the board would scan its history to draw its chips.

## The shape of it

### Data (new, all nullable, session cards only)

On `cards`:

| Column | Type | Meaning |
|---|---|---|
| `agent_kind` | text, check in the kind set | Drives the icon box. The function also writes `cards.icon` with the mapped Phosphor name, so existing readers just work. |
| `agent_estimate_min` | int ≥ 1 | Shown in To do as "~N min". |
| `agent_doing_since` | timestamptz | When the card last entered doing; null while it is elsewhere. |
| `agent_work_seconds` | int, default 0 | Time already spent in doing, summed over every stay. Time = this + (now − `agent_doing_since`) while in doing. |
| `agent_tests` | jsonb `{ passed, failed, failing: [name] }` | Last test result; null = none ran. |
| `agent_files` | jsonb `[{ path, added, removed }]` | Files changed on this card (replace-whole, like `checklist`). Receipt = count + sums. |
| `agent_links` | jsonb `{ pr: { number, url, state }, commit: { sha, url, at } }` | Either part optional. |
| `agent_outcome` | text | One-line result, shown on Done. |
| `agent_blocked` | text | Reason; set = "Blocked" chip. |
| `agent_failed` | text | Reason; set = red ring. Cleared when the agent clears it or moves the card to doing again. |
| `agent_needs_you_kind` | text `'question' \| 'review'`, default `'question'` | Picks `Hand` or `Eye`. |

Kind set (fixed; icon): `code` Code, `bug` Bug, `design` PaintBrush,
`tests` TestTube, `docs` FileText, `research` MagnifyingGlass, `config`
Wrench, `deploy` RocketLaunch. Unknown or missing → the card's icon as
today.

Labels: the agent sends plain strings; the function finds or creates the
board label by text (`labels` / `card_labels`, as the app does). A label
containing `/` or `.` is a path: colour `gray`, shown as typed. Other
labels get a colour from a stable hash of the text over the label palette.

On `agent_sessions`: `status` gains `'paused'` and `'error'`; new
`resumes_at timestamptz`, `status_reason text`, `current_card_id uuid`
(set by the function on every `update_card`; null on start) and
`failed_count int` (kept by the same trigger that keeps the needs-you
count today).

"The card being worked on now" = `current_card_id`, while that card is in
doing and the session is `working`. *(My call: a user editing another
card must not steal the wave and clock, so `updated_at` can't decide it.)*

**Who keeps time** *(my call)*: a `BEFORE UPDATE` trigger on `cards`, for
cards on a session board, owns `agent_doing_since` / `agent_work_seconds`
whenever `column_id` changes — the same for the agent's moves and your
drags. Time taken therefore counts only time in doing, so a card reopened
from Done doesn't count the gap.

**Your edits vs the agent's** *(my call)*: last write wins per field, as
realtime does today. Moving a card out of Done keeps its outcome, tests
and files (they are its history); the outcome shows only while it is in
Done.

**Session states** *(my calls)*:
- `paused` is exempt from Quiet and the 24-hour auto-stop while
  `resumes_at` is in the future (or for 24 hours if none is given); after
  that the Quiet timer counts from `resumes_at`.
- `error` is not an end: the agent can go back to `working`; no
  `ended_at`. The usual Quiet → stopped rule applies.
- Paused and error sessions are active, and on the Agents page they sit
  with "Waiting for you" (expanded rows).
- A failed card does **not** change the session's status by itself. The
  badge adds "· N failed" with the word in `--text-danger`; the session
  panel lists failed cards under Needs you (red `XCircle` instead of
  `Hand`); an Agents row with failed cards expands.
- No session-level activity rows: the panel shows the session's current
  status at the top from `agent_sessions`, and the timeline below holds
  card events only. (Past pauses are not kept; avoids rows tied to a board
  that may be archived.)

**Dismissing** *(my call)*: the card's dismiss X works on all three
flags (question, review, failed). It clears the field in Kolumn only
(watch-only holds), resets `agent_needs_you_kind` to `question`, and the
client writes a `dismissed` `card_activity` row with actor "You". Your
drags on a session board also write a `moved` row with actor "You".

**Labels** *(my calls)*: session boards always use the outline style,
whatever the user's label setting. `labels` on `update_card` replaces the
card's labels (the agent owns labels on its cards); find-or-create by text
never recolours an existing board label, so a colour you change stays.

### Tools (MCP, additions only)

- `plan_cards` card items: `kind?`, `labels?: string[]` (≤ 4),
  `estimate_min?`.
- `update_card`: `kind?`, `labels?`, `estimate_min?`, `tests?: { passed,
  failed, failing? } | null`, `files?: [{ path, added, removed }] | null`,
  `links?: { pr?, commit? } | null`, `outcome?: string | null`,
  `blocked?: string | null`, `failed?: string | null`,
  `needs_you_kind?: 'question' | 'review'`. Descriptions written for the
  agent ("send `files` after each edit, `tests` after each run").
- `set_status`: `status` adds `paused` (with optional `resumes_at` and
  `reason`) and `error` (`reason` required). Going back to `working`
  clears both.
- Each change writes a `card_activity` row with `action` from a fixed set
  (`started`, `note`, `files`, `tests`, `asked`, `dismissed`, `failed`,
  `moved`, `outcome`) and the values in `meta`, so the timeline renders
  from structured data, not parsed text.

### Rendering

- `CardVisual` gets the slots the sandbox had to inject: chips row items,
  the receipt footer, the outcome-as-description, the wave line, the red
  ring, the `Eye` variant, path-label case. Driven by the card's fields
  plus one prop (`agentLive`) for the live card. Non-agent cards render
  exactly as today (pinned by the visual baselines).
- The live clock ticks once a second only on the live card.
- Card detail: an agent branch inside `CardDetailPanel` (same shell),
  reading `card_activity` for that card (newest first, 50, "Show more").
- Session panel: a new panel component on `BoardPanel`'s shell, opened
  from the badge; activity = `card_activity` for the session's boards.
- Realtime: cards already stream; `card_activity` and `agent_sessions`
  updates need to reach open panels (subscribe while open).

## Left to the builder

- Exact migration split, check constraints and limits (path length, file
  count per card, failing-name count).
- Label colour hash details and the find-or-create race.
- Pagination of the timelines; how "Show more" looks (follow the nearest
  sibling list).
- Whether the session panel and the card dialog share one timeline
  component (they should look identical).
- Copy within DESIGN.md's voice.
