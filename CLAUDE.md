# Kolumn — Project Context (development branch)

> **Branch-scoped CLAUDE.md.** This file is tuned for the `development` branch
> and its current focus: polishing and re-architecting the AI workflow. The
> `master` branch has its own broader CLAUDE.md. If you're starting a session
> on a different branch, the contents below may not reflect that branch's
> priorities.

## What this is

Kolumn is a Kanban-first project management app with an AI agent layered on top.
Users manage cards/boards via classic drag-and-drop, OR via a chat sidebar where
Claude operates the same data model through tools.

Stack: **React 19 + Vite 7 + Tailwind v4 + Supabase (Postgres, Auth, Realtime,
Edge Functions) + Anthropic Claude API**.

## Active focus (May 2026, development branch)

**Board Builder.** A new top-level feature being scoped on this branch. Known
shape so far:

- Sidebar tab labeled **"Builder"** using the Phosphor `Blueprint` icon
- Standalone page at the route `/build`
- Sibling to the existing top-level tabs (Search, Chats, Workspace dropdown)

**What it *does* is not yet designed.** Start with a brainstorming pass
(`superpowers:brainstorming`) before touching code — the name "Board Builder"
hints at a structured way to compose a board (templates? AI-assisted
generation? Visual wireframing of columns + card types?), but those are
guesses, not requirements. Get the user to nail down the actual feature
before scaffolding the route or sidebar slot.

The [AI Workflow](#ai-workflow-paused--backlog-preserved) section below is
**paused, not abandoned.** Everything in that backlog (closing the tool-result
loop, prompt caching split, persisting conversations, model ID consolidation,
`classifyModel()` resolution, telemetry) is still real work to do — just not
the active surface. Don't touch AI files except in passing.

**Recent context** (just landed before the focus shift):

- The Workspace dropdown was redesigned into a three-state selector with a
  tight icon vocabulary that future workspace-adjacent work should respect.
  See [Coherency Rules](#coherency-rules) → "Workspace icon vocabulary."
- Bottom-left of the sidebar now shows `display_name` + capitalized `tier` in
  a two-line block (replaces the prior single-line name + caret). The
  `profile.tier` field is the source of truth (`'free' | 'pro' | 'team'`).

UI coherency rules (claude.ai-style: restrained, lime accent, Inter + serif,
1px borders, 8–12px radius) still apply. If Builder introduces new icons,
prefer extending the existing Phosphor vocabulary already in use over importing
new symbols.

Bias: prefer extending an existing pattern over inventing a new one.

## Commands

```bash
npm run dev               # Vite dev server (port 5173)
npm run build             # Production build (runs client build + build:prerender)
npm run build:prerender   # SSR bundle + dist/<route>/index.html + sitemap.xml + robots.txt
npm run preview           # Preview production build (port 4173)
npm run lint              # ESLint
npm run test              # Vitest, single run
npm run test:watch        # Vitest, watch mode
```

## Tech stack

- **React 19** + react-router-dom v7
- **Vite 7** + `@tailwindcss/vite` (Tailwind v4)
- **Zustand** for state — most stores hit Supabase, only `settingsStore` persists locally
- **Supabase** — Postgres + Auth + Realtime + Edge Functions
- **@dnd-kit/core + @dnd-kit/sortable** — drag-and-drop
- **react-hot-toast** — toast system (see Design System → Toasts)
- **@phosphor-icons/react** — primary icon library (see Coherency Rules)
- **react-markdown + remark-gfm** — chat message rendering
- **zod** — runtime validation
- **motion** — selective animation
- **date-fns**, **nanoid**
- **@sentry/react** — error tracking
- **posthog-js** — product analytics
- **Vitest + @testing-library/react + jsdom** — test infrastructure (~25 test files in `src/__tests__/`)

## Architecture

```
src/
├── main.jsx                        # Entry, font imports, auth init
├── App.jsx                         # Router + global Toaster (top-center) + UndoListener
├── index.css                       # @theme tokens, light/dark CSS vars, scrollbar, animations
├── lib/
│   ├── supabase.js                 # Supabase client singleton
│   ├── aiClient.js                 # SSE client to the chat edge function (forwards `mode`)
│   ├── pillAgentLoop.js            # Pill's agent loop — runPillLoop, closed tool_use/tool_result loop
│   ├── toolExecutor.js             # Tool executor — fuzzy title→ID resolver, calls stores
│   ├── realtimeGuard.js            # Wraps realtime subscription setup so a socket failure degrades gracefully
│   ├── accountClient.js            # Client for the `account` edge function (sessions list/revoke, delete-account)
│   ├── seedOnboardingBoard.js      # Seeds the getting-started board for new users
│   └── migrateLocalData.js         # Legacy localStorage → Supabase migration
├── store/                          # Zustand stores
│   ├── authStore.js                # User, session, profile
│   ├── boardStore.js               # Boards, columns, cards + realtime subscriptions
│   ├── boardSharingStore.js        # Per-board members + invitations
│   ├── workspacesStore.js          # Multi-tenant workspaces + members + invitations
│   ├── chatStore.js                # AI chat threads + messages + tool calls
│   ├── noteStore.js                # Private notes — no UI; kept because toolExecutor + notes table use it
│   ├── notificationStore.js        # In-app notifications
│   ├── templateStore.js            # Board/card templates
│   ├── settingsStore.js            # Local-only: sidebar, theme ('system'|'light'|'dark'), font
│   └── selectors.js                # Cross-store derived selectors
├── components/
│   ├── ui/                         # Design-system primitives — see Design System → Primitives
│   │   ├── Avatar.jsx              # Initials avatar, hash-derived color, 4 sizes
│   │   ├── Button.jsx              # 4 variants × 6 sizes, loading + asChild support
│   │   ├── Input.jsx               # Bordered field, leading-icon + error states
│   │   ├── Modal.jsx               # Portal, focus trap, body scroll lock, stacked-modal aware
│   │   ├── Popover.jsx             # Anchored overlay with click-outside + escape
│   │   ├── Menu.jsx                # Popover + Item/Divider/Label sub-components
│   │   ├── Tooltip.jsx             # Hover/focus tip — replaces title= attributes
│   │   ├── Skeleton.jsx            # Default + ai-shimmer tones
│   │   └── SegmentedControl.jsx    # Radiogroup toggle, sliding thumb
│   ├── auth/ProtectedRoute.jsx
│   ├── chat/                       # Chat UI (message list, composer, tool-call cards)
│   ├── workspace/                  # Workspace switcher, settings, member list
│   ├── layout/                     # AppLayout, Sidebar, Header, OfflineBanner
│   ├── board/                      # Board, columns, cards, detail panel, modals
│   ├── settings/                   # Settings modal: shell (SettingsModal) + panes (General = Profile + Preferences, Account = sessions/sign-out/danger zone, Privacy = data protection + export, Billing = plan) + SettingsRedirect
│   ├── marketing/                   # Public marketing shell: MarketingLayout (nav/footer/head meta), FaqItem, PlanGrid, CompareTable
│   ├── ActionCard.jsx              # AI-suggested action card
│   ├── SearchDialog.jsx            # ⌘K search
│   ├── ErrorBoundary.jsx + InlineErrorBoundary.jsx
│   └── ...
├── pages/
│   ├── LandingPage.jsx             # Marketing / public landing
│   ├── marketing/PricingPage.jsx    # /pricing — prerendered; content from src/content/pricing.js
│   ├── OnboardingPage.jsx          # 7-step signup flow (terms → details → plan → upsell → disclaimer → name → role)
│   ├── ForgotPasswordPage / UpdatePasswordPage / PlanPickerPage / UpgradeProPage
│   ├── DashboardPage.jsx
│   ├── BoardsPage.jsx              # Primary kanban view
│   ├── ChatPage.jsx + ChatListPage.jsx
│   ├── WorkspacePage.jsx
│   ├── NotFoundPage.jsx
├── utils/
│   ├── formatting.js               # LABEL_BG, PRIORITY_DOT, AVATAR_COLORS class strings
│   ├── toast.js                    # showToast.{success|error|delete|...} helpers
│   ├── logger.js                   # Sentry wrapper
│   └── ...
├── content/                        # Plain-data content: marketing-routes.js (registry → routes, head meta, sitemap), marketing-nav.js, pricing.js
├── prerender-entry.jsx             # SSR entry used by scripts/prerender.mjs (react-dom/static)
└── __tests__/                      # Vitest specs

supabase/
├── config.toml                     # Local Supabase CLI config
├── schema.sql                      # Tables, triggers, RLS
├── migrations/                     # Versioned SQL migrations
└── functions/
    ├── chat/                       # AI agent edge function
    │   ├── index.ts                # Entry — auth, tier check, Claude API stream
    │   ├── context.ts              # Builds system prompt from user's boards/cards
    │   ├── tools.ts                # 16 tool definitions (create_card, move_card, …)
    │   ├── tier.ts                 # Free/Pro gating + per-tool access list + daily limit
    │   └── stream.ts               # SSE writer
    └── account/                    # Sessions list/revoke + delete-account, used by settings' Account pane
```

### Removed pages (deleted 2026-08-05)

Calendar and Notes were cut to sharpen the product to "AI-powered kanban";
their page files were deleted in the 2026-08-05 repo cleanup (git history
has them). The Supabase `notes` table and `noteStore.js` remain because
toolExecutor still writes notes. If a calendar ever returns, the right
shape is a **board view toggle** (month/week grid of cards with
`due_date`) alongside the column view — not a top-level Calendar page.

## AI Workflow (paused — backlog preserved)

> The Claude agent **was** the active rework target until the focus shifted to
> Board Builder (see [Active focus](#active-focus-may-2026-development-branch)).
> Everything below is still accurate and the backlog at the end is still real
> work — but touch these files only when Builder requires it. If you find
> yourself making non-trivial changes here without an explicit request,
> stop and re-read the active focus section.

### Two AI surfaces, not one

Kolumn has **two** distinct AI surfaces with different jobs. This is the most
important architectural rule on this branch — conflating them is the source of
most past confusion.

| Surface | Where | Job | Tools? |
|---------|-------|-----|--------|
| **Pill** (`QuickAddBar.jsx`) | Mounted on board pages, takes `boardId` prop | The **action** surface. Type intent → AI fires write tools scoped to **this** board. The pill forces `board: boardName` into every tool call. | Yes — write tools, per tier. |
| **Chat** (`ChatPage.jsx`, `/chat`) | Standalone chat route | The **conversation** surface. Discuss what exists, ask questions, get summaries. | **None for free.** Read-only (`search_cards`, `summarize_board`) for paid tiers. |

Single Anthropic endpoint serves both. Backend distinguishes callers via a
`mode` parameter on the request (`'pill' | 'chat'`) and computes the effective
tool list from `(mode × tier)` **server-side**. The client identifies itself;
the server enforces. Never trust the client to filter tools.

Pills on other pages (dashboard, workspace, etc.) are out of scope for now.

### Where AI lives — the complete surface

There is **exactly one** Claude API call in the codebase, and it lives in a
Supabase Edge Function. Everything else is plumbing around it.

| Layer | File | Lines | Role |
|-------|------|-------|------|
| Edge — handler | `supabase/functions/chat/index.ts` | ~290 | Auth → tier check → context build → Claude API stream → SSE re-emit. **Only file that talks to Anthropic.** |
| Edge — system prompt | `supabase/functions/chat/context.ts` | ~250 | Fetches user's boards/columns/cards/notes/members via 6 parallel Supabase queries and assembles a ~1,500-word system prompt. **One template today; needs to branch by `mode`.** |
| Edge — tools | `supabase/functions/chat/tools.ts` | ~240 | 16 tool definitions (schema only; execution happens in the browser). |
| Edge — tier/model | `supabase/functions/chat/tier.ts` | ~110 | Rate limit, per-tool gating, model selection. Hardcodes the model ID in four places. **Needs to extend gating to the `(mode × tier)` matrix.** |
| Edge — SSE infra | `supabase/functions/chat/stream.ts` | ~50 | `SSEWriter` wrapper around a `ReadableStream`. |
| Frontend — pill | `src/components/board/QuickAddBar.jsx` | ~225 | **The action surface.** Mounted per board, forces `board: boardName` into every tool call. Has a fast path that splits comma/newline input and skips the LLM. Drives `src/lib/pillAgentLoop.js` for its multi-round tool loop. |
| Frontend — chat page | `src/pages/ChatPage.jsx`, `ChatListPage.jsx`, `src/components/chat/*` | ~440 total | The conversation surface. Bubbles, composer, markdown rendering. **Chat mode fires no write tools** (enforced server-side by `(mode × tier)`). |
| Frontend — client | `src/lib/aiClient.js` | ~105 | `fetch` to `/functions/v1/chat`; SSE parser; dispatches `onText / onTier / onToolCall / onDone / onError`. Forwards a `mode` parameter. |
| Frontend — store | `src/store/chatStore.js` | ~450 | Zustand: conversations, messages, tierInfo, per-conversation streaming map. **Persists to Supabase via `src/lib/chatSync.js`** (hydrate post-auth, lazy per-thread message load, write-through on every mutation); localStorage is a bounded boot cache. Used by ChatPage; pill bypasses it. |
| Frontend — pill agent loop | `src/lib/pillAgentLoop.js` | ~120 | **The pill's agent loop.** `runPillLoop()` runs up to `MAX_ROUNDS` (4) rounds of model → `tool_use` → browser executes → `tool_result` → model reacts, with proper `tool_use`/`tool_result` pairing. **The tool-result loop is closed here.** |
| Frontend — tool executor | `src/lib/toolExecutor.js` | ~1190 | Fuzzy title→ID resolver, calls boardStore/noteStore. Has a **4-second polling loop** waiting for backend to confirm temp IDs. `search_cards` and `summarize_board` are implemented (toolExecutor.js ~1195 and ~1321). |

Not AI despite the names: `src/components/ActionCard.jsx` (presentational only),
`supabase/functions/check-email/` (signup email validation).

### The Claude call (current state)

- **Model:** the single `MODEL` constant in `supabase/functions/chat/model.ts` — the ONE model literal in the repo. `tier.ts` imports it; `classifyModel` was deleted (2026-07-27).
- **Streaming:** native Anthropic SSE → parsed in `index.ts` → re-emitted as our own SSE protocol (`type: text|tier|tool_call|done|error`).
- **Caching:** three breakpoints (2026-07-27): last tool, static system block (persona + rules), dynamic system block (user data). A card edit invalidates only the dynamic tail; consecutive unchanged turns hit the full prefix. Note: Haiku 4.5's cache floor is 4,096 tokens per prefix. **Telemetry:** every request logs `[chat] usage` (input/cache_creation/cache_read/output tokens + mode/tier/continuation) — check with `get_logs`.
- **Not in use:** extended thinking, batch API, files API, vision, retries, fallback model.
- **History window:** last 20 messages, sliced naively in `chatStore.sendMessage` — can orphan a `tool_use` from its `tool_result` (T3-#8).

### System prompt anatomy (`context.ts`)

Built fresh on every message. Concatenated in this order:

1. Static persona (`"You are Kolumn, a sharp project management assistant…"`)
2. User name, today's date, workspace + team member list
3. Every board → its columns → first 10 card titles per column
4. Overdue + due-today alerts
5. Activity counts (last 7 days)
6. All notes (first 200 chars each) — **note: notes UI is unwired, see Removed pages**
7. Hardcoded Phosphor icon allow-list (~80 names)
8. 18 hand-written instruction rules

**Cacheability rule when editing this file:** keep static text (persona, rules,
icon list, anything user-agnostic) at the top, volatile data (boards, alerts,
activity) at the bottom. The split exists conceptually but is not yet enforced
with separate `cache_control` blocks (T2-#4).

### Tools (16 total — schema in `tools.ts`)

| Group | Tools |
|-------|-------|
| Cards | `create_card`, `move_card`, `update_card`, `delete_card`, `duplicate_card` |
| Batch cards | `move_cards`, `update_cards`, `complete_cards` |
| Card details | `toggle_checklist` |
| Boards | `create_board`, `update_board`, `delete_board` |
| Columns | `add_column`, `delete_column` |
| Members | `invite_member`, `remove_member` |
| Notes ⚠️ | `create_note`, `update_note` — UI is unwired; tools still exposed (T3-#11) |

**Critical:** the tool-call loop is **not closed**. When Claude emits a `tool_use`,
the edge function streams it to the browser, the browser executes it against
Zustand + Supabase, and the result is **never reported back to the model**. Multi-step
requests ("create a board then add 5 cards") can desync silently. Don't add a new
tool without a plan for how its outcome reaches the model on the next turn (T1-#1).

### Tier & gating (`tier.ts`)

Tier names below are placeholders — the tier system is being redesigned (see
the `Tier system` note in this file). The principle is what matters: tools are
gated by **(surface × tier)**, not just tier.

| Surface × tier | Free | Pro / Teams |
|----------------|------|-------------|
| **Pill** (write side) | 3 create_* tools | All 16 write tools |
| **Chat** (read side) | None — pure text Q&A | `search_cards`, `summarize_board` (read-only) |

- Daily message limit (currently 20 for free) lives in `tier.ts` and increments via the `increment_chat_usage` RPC. If that RPC errors, the function 500s with no fallback.
- `classifyModel(message, tier)` exists and returns Haiku in **both** branches — dead code that pretends to route by intent. Decide: actually branch (Sonnet for complex writes, Haiku for reads) or delete the path (T2-#6).
- **Destructive vs Pro-only drift:** the frontend's destructive-confirmation list (`isDestructive()` in `toolExecutor.js`) and the backend's `PRO_ONLY_TOOLS` list don't match. Free users can't even reach the confirmation UI for deletes (already blocked server-side), but Pro users get an in-chat approval. Pick one source of truth (T3-#10).
- **Read-only tools are implemented** — `search_cards` and `summarize_board` are real (`toolExecutor.js`). Note `filterToolsForMode` in `tier.ts` grants `CHAT_READ_TOOLS` to **every** tier today; the paid gate is deferred. The marketing site states them as available on all plans, so re-gating them means updating `src/content/pricing.js` and `src/content/solutions/_shared.js` in the same change.

### Rework backlog (ranked — read before changing AI code)

**T1 — architecture & correctness:**
1. **Implement the `mode` parameter** end-to-end (`aiClient.js` → `index.ts` → `tier.ts`). Backend computes effective tool list from `(mode × tier)`. Without this, the pill/chat split is policy, not enforcement.
2. ✅ **DONE — Strip write tools from the chat path.** Chat mode fires no write tools; the effective tool list is computed server-side from `(mode × tier)`.
3. ✅ **DONE — Close the tool-result loop.** `src/lib/pillAgentLoop.js` (`runPillLoop`, `MAX_ROUNDS`) runs proper multi-round `tool_use`/`tool_result` pairing: after the browser executes a tool, the result is fed back as a `tool_result` block so the model can react and chain steps.
4. ✅ **DONE — Persist conversations to Supabase.** `chat_threads` / `chat_messages` (`2026-07-27-chat-persistence.sql`) with per-user RLS; `src/lib/chatSync.js` is the sync layer (bounded keyset reads, mapped writes); server is truth, localStorage is a bounded boot cache (30 threads / 100 msgs, legacy `localOnly` exempt). Pre-persistence local chats stay `localOnly` and never sync.
5. **Replace the 4s temp-ID polling in `toolExecutor.js`** with the existing realtime subscription in `boardStore`.

**T2 — cost, latency, instrumentation:**
6. ✅ **DONE — prompt branches by mode/tier** (chat ruleset, free-pill compact ruleset, pro-pill rulebook).
7. ✅ **DONE — cached static prefix + dynamic tail** with a third breakpoint on the dynamic block (see The Claude call above).
8. ✅ **DONE — `MODEL` constant in `model.ts`.**
9. ✅ **DONE — `classifyModel` deleted** (was dead: both branches identical and the call site passed `""`).
10. ✅ **DONE — `[chat] usage` log line per request** (all four token fields + mode/tier/model/continuation). Continuation/history payloads are now validated server-side (caps + tool_use linkage; clients clamp tool_results to 10k chars/block).

**T3 — UX, cleanup, parity:**
11. ✅ **DONE — `search_cards` and `summarize_board` implemented.** Open question is gating, not implementation: they are ungated across tiers (see Tier & gating).
12. **Verify pill fast-path parity.** QuickAddBar's comma/newline split path bypasses the LLM — make sure it applies the same defaults the LLM path produces.
13. **Token-budget history** instead of "last 20 messages"; never trim a `tool_use` away from its paired `tool_result`.
14. **Resolve cards by ID** for cross-card lookups (move, update). Pill writes are already board-pinned, but card titles within a board can still collide.
15. **Reconcile destructive vs pro-only** so the two lists don't drift (see Tier & gating above).
16. **Drop unwired note tools** until the notes UI returns. They bloat the prompt and tempt the model into dead-end actions.

### AI-specific conventions

- **One Claude entry point.** All Anthropic API calls live in `supabase/functions/chat/index.ts`. There is no `ANTHROPIC_API_KEY` in the frontend and there shouldn't be. If you find yourself wanting a second AI surface, propose it first.
- **Model IDs:** never hardcode in source files — import `MODEL` from `supabase/functions/chat/model.ts` (the repo's single model literal).
- **New tools require a result-reporting plan.** A tool that returns nothing to the model is a footgun. Document how the outcome reaches the next turn (via `tool_result`, refreshed context, or both).
- **System prompt ordering:** static prefix first, volatile tail last. Don't sprinkle dates, IDs, or counts into the static prefix.
- **Telemetry:** prefer `src/utils/logger.js` over ad-hoc `console.log` for anything you want to survive into production. The edge function logs go to Supabase function logs — readable via `supabase functions logs chat` or the MCP `get_logs` tool.
- **Schema source of truth:** the Anthropic API. When checking caching or extended-thinking behavior, use the `claude-api` skill (which fetches current docs) instead of going by memory.

## Subsystems

### Workspaces (`workspacesStore.js`)

Multi-tenant containers. Tables: `workspaces`, `workspace_members`,
`workspace_invitations`. Boards can be **workspace-scoped** (`workspace_id` set) or
**personal** (`workspace_id` null, optionally shared via `board_members`). The
two sharing systems coexist — `boardSharingStore` handles the lightweight per-board
flow, `workspacesStore` handles tenant-scoped membership.

### Realtime sync

`boardStore` subscribes to `postgres_changes` on `boards`, `columns`, `cards`
after auth, tears down on unmount. Last-write-wins merge.

### localStorage migration

`migrateLocalData.js` is wired into `AppLayout` and offers a banner to import
legacy localStorage data into Supabase on first sign-in. Likely vestigial — verify
before removing.

## Design System

### Tokens (source of truth: `src/index.css`)

All design tokens are CSS variables defined in `@theme {}` and `:root /
[data-theme="light"|"dark"]` blocks. **Never hardcode hex codes — always reference
the token.**

- Surfaces: `--surface-page`, `--surface-card`, `--surface-raised`, `--surface-hover`, `--surface-input`, `--surface-sidebar`
- Borders: `--border-default`, `--border-subtle`, `--border-focus`
- Text: `--text-primary`, `--text-secondary`, `--text-muted`, `--text-faint`
- Accents: `--accent-lime`, `--accent-lime-dark`, `--accent-lime-wash`
- Buttons: `--btn-primary-bg`, `--btn-primary-text`, `--btn-primary-hover`
- Labels: `--label-{red|blue|green|yellow|purple|pink|gray}-{bg|text}`
- Phosphor palette (raw): `--color-{cream|sand|ink|charcoal|stone|mist|lime|copper|honey|mauve|...}`

Both light and dark variants are defined. Components use `var(--token)` via
Tailwind arbitrary values: `bg-[var(--surface-card)]`.

### Typography stack

| Token            | Font                  | Use                                |
|------------------|-----------------------|------------------------------------|
| `--font-sans`    | Inter Variable        | Main app text                      |
| `--font-logo`    | Clash Grotesk         | "Kolumn" wordmark + pre-auth display (300) |
| `--font-heading` | Clash Grotesk         | Page titles (weight 425)           |
| `--font-mono`    | IBM Plex Mono         | Code, IDs, paths (JetBrains Mono falls in behind it) |
| `.landing-font`  | Inter Variable        | Landing page scope — same voice as the app; no serif override (Sentient dropped 2026-09-01, Google Sans pill font dropped 2026-08-05) |

### Primitives

`src/components/ui/` is the design-system layer. **Always reach for these
primitives before hand-rolling — they encode the coherency rules.** Tests live
in `src/__tests__/{Button,Input,Menu,Popover,Tooltip}.test.jsx`. (The
button/input/menu/ghost-button decision mockups were pruned 2026-07-24; the
rules they encoded live on in this file and the components themselves.)

| Primitive  | API surface                                                       |
|------------|-------------------------------------------------------------------|
| `Avatar`   | `name`, `size` (xs/sm/md/lg), `ring`. Hash-derived color.         |
| `Button`   | `variant` (primary/secondary/ghost/destructive — no lime accent, see Coherency Rules), `size` (sm/md/lg + icon-{sm,md,lg}), `loading`, `loadingText`, `asChild` (Slot pattern). Defaults to `type="button"`. |
| `Input`    | `error`, `leadingIcon`, `wrapperClassName`. 1px ink focus border. |
| `Modal`    | `open`, `onClose`, `contentClassName`. Portal, focus trap, body scroll lock, stacked-modal aware (only topmost responds to Escape). Suppresses stale `:focus-visible` on trigger after mouse-driven close. |
| `Popover`  | `open`, `onOpenChange`, `placement` (bottom-start/bottom-end/top-start/top-end), `panel`, `closeOnEscape`, `closeOnOutsideClick`. |
| `Menu`     | Wraps `Popover`. Sub-components: `Menu.Item` (with `icon`, `shortcut`, `destructive`, `selected`, `checkbox`), `Menu.Divider`, `Menu.Label`. |
| `Tooltip`  | `content`, `placement`, `delay` (default 300ms), `disabled`. Wraps a single child. |
| `Skeleton` | `variant` (block/line/circle/pill), `tone` (default/ai), `width`, `height`. |
| `SegmentedControl` | `options` (`[{value, label?, icon?, ariaLabel?}]`), `value`, `onChange`, `ariaLabel`. Radiogroup semantics, sliding thumb. |
| `InlineNotice` | The persistent ("wash") tier of the error grammar: mono 12px, 18px default Phosphor icon, 1px border, 10px radius. `variant` (info/error/warn/danger/success), `icon` (node or `false`), `action` (node, e.g. Retry), `onDismiss`. Errors/danger get `role="alert"`. |
| `FieldError`   | Micro tier: single-input validation line. Mono 11px + 13px icon, no box. Self-guards on falsy children. |

### Other shared helpers

- `src/utils/formatting.js` — `LABEL_BG`, `LABEL_BG_QUIET`, `PRIORITY_DOT`, `AVATAR_COLORS` exported as Tailwind class strings (not components). Use these instead of hand-coding label/priority colors.
- `src/utils/toast.js` — `showToast.{success|error|delete|archive|restore|info|warn|overdue}`. Powered by `react-hot-toast`. Configured globally as `<Toaster position="top-center">` in `App.jsx`. Style: 420px fixed width, 1px ink border, 10px radius, JetBrains Mono 12px, Phosphor icon + message + dismiss button. Hue = meaning: lime (success/restore), copper (error = failure), red (delete = destructive receipt, carries Undo), honey (warn/overdue/offline = warning/time). Saturated fills are theme-stable with the ink border in both themes; only the two pale fills (`info`, `archive`) theme via `--toast-*` tokens, including the brighter `--toast-pale-border` they need on a dark page. **Never roll your own toast — always import this helper.** `showToast.offline(msg)` returns a persistent (duration ∞) honey toast with a pulse dot for connectivity state; pair with `showToast.dismiss(id)`. Solid toast fills are reserved for transient/floating messages — persistent inline errors use `InlineNotice` (wash) or `FieldError` (micro). Decision records: docs/design-mockups/error-style-decisions{,-3}.html (R2 mockup pruned 2026-07-24; its outcome is captured in the Buttons coherency rule below).
- `src/hooks/useKeyboardShortcuts.js`, `src/hooks/useAppData.js`, `src/hooks/useBoardDnd.js` — extracted hooks. Prefer these over reinventing.

## Coherency Rules

These are the rules that make the app feel like one app. Don't violate them
without a deliberate reason discussed with the user.

- **Icons: Phosphor only.** `@phosphor-icons/react` is canonical. `DynamicIcon` has a `LEGACY_ICON_REMAP` table that translates old lucide-style names persisted in DB rows — leave it in place, do not extend it.
- **Colors: tokens only.** Reference `var(--token)` from `src/index.css`. No new hex codes anywhere.
- **Inputs: 1px ink (`#1B1B18`) border on focus.** No lime focus ring, no glow. Hover bumps border from sand to mist.
- **Modals: no backdrop blur.** Just dimmed ink overlay (`rgba(27,27,24,0.45)`). Perf + visual win.
- **Toasts: always `showToast.*` from `src/utils/toast.js`.** Never roll inline. Pick the most specific intent (`delete` not `error`, `restore` not `success`).
- **Buttons: ink for every affirmative action (create/save/submit/retry), red (`--color-red`) for destructive.** There is no lime button — the `accent` variant was removed 2026-07-15 after an audit found it split "create" across two hues (New Board was ink, New chat was lime) and that three hand-rolled lime buttons shipped `text-white` at 1.61:1. Lime survives as a *state* color (selection `--accent-lime-soft`, success toasts/notices, badges), never as a button fill. Copper means *failure* (errors); red means *destructive intent* (buttons, menu items, confirm dialogs). Destructive hover affordances (delete/remove/leave) use red; copper hovers that remain are non-destructive accents (options, toggles, active indicators). (R2 decision mockup pruned 2026-07-24 — this paragraph is the record.)
- **Border radius: 8px small (buttons, inputs), 10-12px raised (modals, panels, tiles).** Deliberate exception: kanban card surfaces (`Card`, `AICardSkeleton`, `InlineCardEditor`, `CardDetailPanel`) use 16px (`rounded-2xl`) — a product choice; don't "fix" them back to 12px.
- **Shadows: minimal.** Default raised shadow is `0 4px 24px rgba(27,27,24,0.10)` (matches toasts).
- **Motion: tokens + `transform`/`opacity` only (2026-07-28 motion pass).** Durations/easings live as `--dur-*`/`--ease-*` tokens in `@theme`; JS deferred-unmount timers mirror them via `src/constants/motion.js` (`OVERLAY_EXIT_MS`/`MODAL_EXIT_MS`) — keep the pair in sync. `Modal` animates via `data-state`/`data-animated` (opt out with `animated={false}` for bespoke animation, e.g. QuickAddBar's pill-bounce). Reduced motion is two-trigger: OS `prefers-reduced-motion` + the Settings → Accessibility `motion` preference stamped as `data-motion` on `<html>` (`src/utils/motion.js`); every new keyframe/animation class must be added to BOTH selector lists in index.css's reduced-motion guard, and JS-driven animation (sprite loops, dnd drop) must consult `useReducedMotion()`.
- **Card field names are snake_case** (DB columns). See Key Data Shapes.
- **Workspace icon vocabulary.** The workspace dropdown uses a tight three-icon typology — re-use it for any future workspace-adjacent surface so the visual language stays consistent:
  - `CubeFocus` (weight=regular) → aggregate / "all workspaces" view (the `null` sentinel, default)
  - `Cube` (weight=regular) → virtual / "Personal" (the `'personal'` sentinel; user's private boards + shared-with-me)
  - `Cube` (weight=fill, color via `resolveWorkspaceColor`) → a specific real workspace (UUID). Color comes from `WORKSPACE_COLORS` in `src/constants/colors.js`.
- **`activeWorkspaceId` sentinel encoding.** Three states: `null` = All (default, every section renders in Sidebar), `'personal'` = Personal only (personal + shared, no Spaces), UUID = that specific workspace. Anywhere you read this value as "is a real workspace" must explicitly check `value && value !== 'personal' && workspaces[value]` — naive `if (activeWorkspaceId)` will misread `'personal'` as a UUID.

## Key data shapes

### Card (`cards` table — DB uses snake_case)
```
id, board_id, column_id, position,
task_number, global_task_number,
title, description, icon, completed,
assignee_refs, assignees, assignee_name, priority, due_date,
labels, checklist,
created_at, updated_at
```

Common pitfall: it's `assignee_name`, NOT `assignee`. It's `due_date`, NOT `dueDate`.

**Assignee identity (changed 2026-07-20, `2026-07-20-assignee-refs.sql`).**
`assignee_refs jsonb` = `[{ name, id }]` is now the **canonical** assignee
identity (`id` is the member's profile id, or `null` for free-text
non-members). `assignees text[]` and `assignee_name` are a **derived name
mirror** maintained by the DB — a `BEFORE` trigger (`sync_assignee_refs`)
resolves the names a client writes to member ids and keeps `assignee_refs` in
sync; member renames propagate **by id** (`rename_member_in_board_cards`
trigger), so namesakes never collide. Clients keep writing the name mirror as
before and every existing reader still uses it. **Never write `assignee_name`
(or `assignees`) as the source of truth on its own — the trigger derives it and
will overwrite anything inconsistent with `assignee_refs`.**

### Board store shape (Zustand)
```js
{
  boards:        { [id]: { id, name, icon, owner_id, workspace_id, next_task_number } },
  columns:       { [id]: { id, board_id, title, position } },
  cards:         { [id]: <Card> },
  activeBoardId,
  loading,
}
```

### Card creation vs editing
- **New task** → creates card in Supabase, shows `InlineCardEditor` inline.
- **Existing task** → click opens `CardDetailPanel` (centered modal, max-w-3xl, 50–90vh). The "Panel" name is historical — it used to be a right-side panel and was migrated to a modal; the filename was kept to avoid churn.

## Database

Tables: `profiles`, `workspaces`, `workspace_members`, `workspace_invitations`,
`boards`, `board_members`, `board_invitations`, `columns`, `cards`, `notes`,
plus `chat_usage` (daily message-count tracking) and, since 2026-07-27,
`chat_threads` / `chat_messages` (`2026-07-27-chat-persistence.sql`) —
conversation persistence with per-user RLS (messages' with-check also proves
thread ownership; FKs alone don't). Client-generated UUIDs are the PKs.

**Removed 2026-07-20** (`2026-07-20-index-and-plans-cleanup.sql`): the `plans`
table and `profiles.plan_id` were dropped. `profiles.tier`
(`'free' | 'pro' | 'team'`) is the sole source of truth for plan/tier; there is
no plan subsystem to reconcile against.

Triggers:
- Auto-create profile on signup
- Auto-add owner to `board_members` on board creation
- Auto-accept pending invitations on new user signup
- Auto-update `updated_at` on cards / notes
- **`global_task_number` is assigned atomically by a DB sequence + `BEFORE INSERT`
  trigger** (`2026-07-20-atomic-global-task-number.sql`) — the value the client
  sends is ignored. Do not compute it client-side.
- `sync_assignee_refs` / `rename_member_in_board_cards` keep the assignee name
  mirror in sync with `assignee_refs` (see Card data shape).

RLS: users see boards they're members of. Notes are private per user. Workspaces
have member-based RLS.

Migrations live in `supabase/migrations/`. `supabase/schema.sql` was
regenerated/patched on 2026-07-20 and is again the **authoritative** canonical
full schema — treat it as the source of truth.

## Conventions

- **Commits**: conventional with scope — `feat(ai):`, `fix(chat):`, `style(ai):`, `refactor(board):`, `docs:`. On this branch most commits should use the `ai`, `chat`, or `prompt` scope.
- **Plans / specs**: `docs/superpowers/{plans,specs}/YYYY-MM-DD-<topic>.md`. Use the superpowers skills (`brainstorming` → `writing-plans` → `executing-plans`) for non-trivial work.
- **Verifying changes**: `npm run build` for type/syntax sanity, `npm run test` for behavior, `npm run lint` for style.
- **UI changes**: open the dev server in a browser and exercise the feature, including edge cases. Don't claim "done" without seeing it run.
- **Edge-function changes**: deploy with `supabase functions deploy chat` (or use the Supabase MCP `deploy_edge_function`) and tail logs with `supabase functions logs chat` while exercising the chat in a browser. Type-checking with `deno check supabase/functions/chat/index.ts` catches most edge-function bugs before deploy.
- **Anthropic API questions** (caching semantics, model IDs, tool-use protocol, extended thinking, batch): use the `claude-api` skill to fetch current docs. Don't go by memory — the API surface changes.
- **Marketing pages.** Every public marketing route is an entry in `src/content/marketing-routes.js` (path, title, description, JSON-LD, lazy component). The registry drives routing, head tags, the nav dead-link test, the sitemap and prerendering. Nav/footer links live in `src/content/marketing-nav.js` and may only point at registered routes. Pricing numbers live only in `src/content/pricing.js`; `tier.ts`'s free limit is pinned to it by test. Production uses `node scripts/serve-prod.mjs` (not `serve -s`) because `-s` prepends an unconditional rewrite that bypasses file-existence checks, making prerendered pages unreachable; `serve-prod.mjs` uses the same `serve-handler` library (so security headers from `public/serve.json` still apply) but only applies the SPA fallback for paths with no real file. `npm run build` runs three phases: client build, an SSR build of `src/prerender-entry.jsx` into `dist-ssr/`, and `scripts/prerender.mjs` which writes static HTML per route plus `sitemap.xml` and `robots.txt`. The prerender pipeline must keep two constraints: the server-side render resolves each route's module directly via a `load` factory while the browser keeps `lazy()` for code-splitting, and it passes `progressiveChunkSize: Infinity` so page content inlines directly instead of deferring to segments. Nothing in the prerender import graph may touch `src/lib/env.js` (it throws without Supabase env vars during the Node build phase), which is why `src/components/marketing/useMarketingUser.js` reads the auth store through a dynamic `import()` inside an effect rather than a static import.

## Environment setup

1. Create a Supabase project at supabase.com, disable email confirmation in Auth settings.
2. Run `supabase/schema.sql` in the SQL Editor (or use `supabase db push` with the CLI).
3. Copy `.env.example` to `.env.local` and fill in:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Edge Functions need `ANTHROPIC_API_KEY` set in Supabase → Edge Functions → Secrets.

## Important notes

- Tailwind v4 uses `@theme {}` blocks in CSS — there is no `tailwind.config.js`.
- `lucide-react` was removed; `@phosphor-icons/react` is the only icon library. Legacy lucide names persisted in DB are remapped at render time by `DynamicIcon`.
- `settingsStore` is the only store that persists locally (sidebar, theme, font). All other state lives in Supabase. Theme is `'system' | 'light' | 'dark'`; a persisted legacy `'default'` value migrates to `'light'`.
- Realtime is wired but uses last-write-wins; expect transient flicker on simultaneous edits.
- Sentry + PostHog are wired in production; check `src/utils/logger.js` before adding ad-hoc `console.error`.
