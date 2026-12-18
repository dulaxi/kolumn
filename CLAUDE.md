# Kolumn — Project Context

> **Branches.** `master` is the release branch — the clean, shipped version.
> `development` is where work lands first; it is merged into `master` with a
> `Merge development into master: <summary>` commit. Bigger pieces of work
> get their own `feat/*` / `fix/*` branch (often in a `.claude/worktrees/`
> worktree) and merge into `development` when done. Delete a branch once it
> is merged. This file is the same on both branches.

## What this is

Kolumn is a Kanban-first project management app with an AI agent layered on top.
Users manage cards/boards via classic drag-and-drop, OR via a chat sidebar where
Claude operates the same data model through tools.

Stack: **React 19 + Vite 7 + Tailwind v4 + Supabase (Postgres, Auth, Realtime,
Edge Functions) + Anthropic Claude API**.

## Active focus (December 2026)

**Implementing Claude's design system across the app.** [DESIGN.md](DESIGN.md)
is the canonical rulebook: claude.ai's *structure* (radius, sizing, spacing,
restraint — measured from the live site, not guessed) with Kolumn's own
identity (cream/ink/lime palette, Inter + Clash Grotesk + JetBrains Mono,
Klay). The work is bringing every surface onto it:

- When matching a claude.ai surface, measure it (computed styles in a
  browser, or the user's pasted DOM/CSS), map values onto DESIGN.md's
  scales, and compare live in both themes. A value that fits no scale means
  the scale needs a new step — add it to DESIGN.md first.
- Settle taste calls with a temporary dev-only `/sandbox/*` comparison page,
  then delete it. The one permanent sandbox is `/sandbox/system`, the
  catalog of every `ui/` primitive in both themes; `npm run visual` diffs it.
- Every decision is recorded in DESIGN.md, not here. Clear its "Known debt"
  list as you go.
- **Before any UI work is committed as done or merged into `development`,
  run the `design-review` skill** (`.claude/skills/design-review/`). The
  guard tests check values; the review checks choices (primitives, sibling
  match, states, spec-vs-DESIGN conflicts). A feature spec or approved
  mockup never overrides DESIGN.md until the owner's pick is recorded there.

**Agent sessions (built 2026-12-15)** — the old Board Builder slot (no
longer parked) became **Agents** (`/agents`, sidebar tab "Agents"; `/build`
redirects there). Outside agents (Claude Code, Codex) keep a session board
updated over MCP; see Subsystems → Agent sessions.

**Parked (not abandoned):**
- **AI workflow** — paused; due for a rework. Don't touch AI files
  (`supabase/functions/chat/`, `src/lib/{aiClient,pillAgentLoop,toolExecutor}.js`,
  the ask path in `components/board/composer/useAgentRun.js`, chat UI)
  except in passing. The old write-up is in git
  history (CLAUDE.md before this change).
- **Klay remake** — runs in its own branch/worktree (`feat/klay-remake`).

Bias: prefer extending an existing pattern over inventing a new one.

## Commands

```bash
npm run dev               # Vite dev server (port 5173)
npm run build             # Production build (runs client build + build:prerender)
npm run build:prerender   # SSR bundle + dist/<route>/index.html + sitemap.xml + robots.txt
npm run visual            # Screenshot-diff /sandbox/system (both themes) against src/__tests__/__visual__/ baselines
npm run visual:update     # Rewrite those baselines — only for an intended change, committed with it
npm run og                # Regenerate public/og/*.png share images (renders /sandbox/asset-preview); run from the main checkout, worktree fonts 403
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
│   ├── migrateLocalData.js         # Legacy localStorage → Supabase migration
│   ├── projectSync.js              # Supabase reads/writes for projects (returns { ok, data })
│   ├── contextFiles.js             # Context-file upload/list/delete: `context-files` bucket + `context_files` rows, 30 MB cap
│   ├── projectStats.js             # Derived numbers for a project card (pure; boards, cards, members)
│   ├── chatPlaceCrumbs.js          # Chat page breadcrumb by place: [project /] board / title, plus the way back for board chats
│   ├── chatTime.js                 # How a chat's time reads in a list: "3h ago", "Yesterday", day headings (pure)
│   ├── composerParse.js            # Board composer parsing: dates, #labels, !priority, list splitting, planCards (@person / @section on a card), card-vs-ask guess (pure)
│   ├── composerTools.js, composerEntities.js   # Composer tool catalog (built-in + user `/` tools) and `@` mention ranges (pure)
│   ├── boardArrange.js             # /sort and /group done on the board, no AI: sortOrder, groupOrder, positionChanges (pure; applied by composer/useArrange)
│   ├── agentKeys.js                # Personal agent keys: generate `kol_…`, SHA-256 hash (in step with mcp/auth.ts), the MCP URL
│   └── composerPreview.js, boardSnapshot.js, composerHint.js   # Live-preview matcher, run snapshot (for Undo), smart hint (pure)
├── store/                          # Zustand stores
│   ├── authStore.js                # User, session, profile
│   ├── boardStore.js               # Boards, columns, cards + realtime subscriptions
│   ├── boardSharingStore.js        # Per-board members + invitations
│   ├── workspacesStore.js          # Multi-tenant workspaces + members + invitations
│   ├── projectsStore.js            # Projects (camelCase: ownerId, archivedAt) — optimistic, rollback + toast, no local persistence
│   ├── pins.js                     # Pure helpers over settingsStore `pins` (pinnedBoardIds, visiblePins)
│   ├── chatPlace.js                # chatsForBoard / chatsForProject / messageCount selectors
│   ├── chatStore.js                # AI chat threads + messages + tool calls
│   ├── noteStore.js                # Private notes — no UI; kept because toolExecutor + notes table use it
│   ├── notificationStore.js        # In-app notifications
│   ├── templateStore.js            # Board/card templates
│   ├── settingsStore.js            # Local-only: sidebar, theme ('system'|'light'|'dark'), font, pins, composer `userTools` / `composerScope` / `composerMode` / `composerHidden`
│   ├── cardSelection.js            # Selected cards on the open board (composer selection menu, right-click menu)
│   ├── composerMarks.js, composerContext.js   # Card marks (preview / working / answer) and the `@`-mentioned / dropped context cards
│   ├── agentStore.js               # Agent sessions (realtime, reconnects) + personal keys; markStopped, stopStale, dismissNeedsYou
│   ├── agentSessions.js            # Pure: sessionState (waiting/working/quiet/done/stopped), groups, needsYouTotal, visibleSessions, sessionHref
│   └── selectors.js                # Cross-store derived selectors
├── components/
│   ├── ui/                         # Design-system primitives — see Design System → Primitives
│   │   ├── Avatar.jsx              # Initials avatar, hash-derived color, 4 sizes
│   │   ├── Button.jsx              # 4 variants × 11 sizes, loading + asChild support
│   │   ├── Input.jsx               # Bordered field, leading-icon + error states
│   │   ├── Modal.jsx               # Portal, focus trap, body scroll lock, stacked-modal aware
│   │   ├── Popover.jsx             # Anchored overlay with click-outside + escape
│   │   ├── Menu.jsx                # Popover + Item/Divider/Label/Sub sub-components
│   │   ├── Tooltip.jsx             # Hover/focus tip — replaces title= attributes
│   │   ├── Skeleton.jsx            # Default + ai-shimmer tones
│   │   └── SegmentedControl.jsx    # Radiogroup toggle, sliding thumb
│   ├── auth/ProtectedRoute.jsx
│   ├── chat/                       # Chat UI (message list, composer, tool-call cards)
│   ├── workspace/                  # Workspace switcher, settings, member list
│   ├── layout/                     # AppLayout, Sidebar, Header, OfflineBanner; sidebarSelection.js (the one selected sidebar row)
│   ├── board/                      # Board, columns, cards, detail panel, modals; BoardPanel (board-as-project panel) + BoardChatPeek
│   │   └── composer/               # Docked board composer — bar + quick-add, `/` tools menu and slash forms, `@` mentions, context chips and the + menu, agent runs (Stop, answer line, Undo), live preview, voice; `use*` hooks hold the logic
│   ├── projects/                   # ProjectCard, ProjectBoardCard, ContextRows (instructions + files), CreateProjectModal
│   ├── agents/                     # ConnectAgentDialog (name a key, then show it once with the Claude Code / Codex setup); the key list is settings/AgentKeysList, the board header badge board/AgentBoardBadge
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
│   ├── ProjectsPage.jsx            # /projects — list, view menu (All/Yours/Shared/Archived)
│   ├── ProjectPage.jsx             # /projects/:id — boards, chats, context
│   ├── AgentsPage.jsx              # /agents — sessions grouped Needs you / Working / Finished, Connect an agent
│   ├── ChatPage.jsx + ChatListPage.jsx         # /threads + /threads/:id — the UI says "Threads"; old /chat links redirect (ChatToThreads)
│   ├── WorkspacePage.jsx
│   ├── NotFoundPage.jsx
├── hooks/                          # useAppData, useBoardDnd, useKeyboardShortcuts, …
│   └── useNow.js                   # useNow(ms): the time, ticking — for labels that age on their own ("Quiet for 11 min")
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
    ├── account/                    # Sessions list/revoke + delete-account, used by settings' Account pane
    └── mcp/                        # MCP server for outside agents (see Subsystems → Agent sessions); *.test.ts run with `deno test --no-lock`
        ├── index.ts                # Entry — `kol_` key auth, rate limit, JSON-RPC over HTTP
        ├── protocol.ts, tools.ts   # MCP handshake + tools/list / tools/call; the six tool schemas
        ├── validate.ts, guard.ts   # Argument limits; ownership checks (pure)
        ├── cardOps.ts              # What an update writes to a card and a session (pure)
        └── handlers.ts             # The database calls (service role, every row filtered to the key's user)

scripts/mcp-smoke.mjs               # Live smoke test of the deployed MCP endpoint: node scripts/mcp-smoke.mjs <url> <kol_key>
```

### Removed pages (deleted 2026-08-05)

Calendar and Notes were cut to sharpen the product to "AI-powered kanban";
their page files were deleted in the 2026-08-05 repo cleanup (git history
has them). The Supabase `notes` table and `noteStore.js` remain because
toolExecutor still writes notes. If a calendar ever returns, the right
shape is a **board view toggle** (month/week grid of cards with
`due_date`) alongside the column view — not a top-level Calendar page.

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

### Agent sessions (`agentStore.js`, `supabase/functions/mcp/`)

Outside agents (Claude Code, Codex) connect to Kolumn's MCP server and keep a
board of their work up to date while the person watches. Watch-only: the
person reads, drags, answers and dismisses; nobody in Kolumn drives the agent.
Spec: `docs/superpowers/specs/2026-12-15-agent-sessions-design.md`; the look
is DESIGN.md → Agent sessions.

- **Connecting.** The MCP server is the `mcp` edge function at the Supabase
  functions URL (`<project>.supabase.co/functions/v1/mcp`, `verify_jwt` off).
  The credential is a personal key, `kol_` + 43 random characters, made in the
  Connect dialog and shown once. Only its SHA-256 hash is stored
  (`agent_keys.secret_hash`); the app never selects it. `agent_use_key` checks
  a key and allows 120 calls a minute per key (then 429 with `Retry-After`).
  Keys are listed and revoked in Settings → Account.
- **Before production:** the MCP address must move to a Kolumn domain before
  keys go to users (people paste it into their agents' config, so it can't
  change later). `scripts/mcp-smoke.mjs` derives the REST origin from the MCP
  URL and needs a look at the same time.
- **Tools:** `start_session` (title, tool, optional project; makes 1–10 boards),
  `list_projects`, `plan_cards` (adds cards to To do), `update_card` (move by
  role, note, needs-you, checklist, title, description), `set_status`
  (working / waiting with a question / done), `get_session`. The function runs
  with the service role, so `handlers.ts` filters every row to the key's user
  and `guard.ts` answers every miss "Not found". A key writes only boards its
  user's sessions made, and their cards. A failed call leaves the session
  and its cards as they were (it may use up task numbers, and a failed
  `start_session` cleans up after itself on a best-effort basis).
- **Session boards** carry `boards.agent_session_id`; their three columns
  carry `columns.agent_role` (`todo` / `doing` / `done`), so the person may
  rename or reorder them. A card in `doing` on a working session wears the
  blue `working` mark and shows `cards.agent_note` (the "now doing" line).
  Returning to a session board refetches its cards (`setActiveBoard`).
- **Needs you** is a card flag (`cards.agent_needs_you`, the question). The
  DB trigger `agent_recount_needs_you` keeps `agent_sessions.needs_you_count`
  in step. "Waiting" is not stored: a session waits when that count is above
  0 or `waiting_for` (a session-level question) is set. The sidebar's Agents
  badge counts flagged cards plus waiting questions, over the sessions the
  Agents page shows (those with an active board); stopped sessions don't count.
- **How a session ends:** the agent calls `set_status done`; the person picks
  "Mark as stopped" on /agents; or the Agents page stops a session that has
  read as quiet (working, nothing asked, no write for 10 min) for 24 hours.
  Any later write from the agent makes it working again. A done session's
  flagged cards still call the person; a stopped one's leave the count.
- **Not built:** step 2 — "Sign in with Kolumn" (OAuth) for ChatGPT. Every
  feature is free for now.

### localStorage migration

`migrateLocalData.js` is wired into `AppLayout` and offers a banner to import
legacy localStorage data into Supabase on first sign-in. Likely vestigial — verify
before removing.

## Design System

> **Canonical: [DESIGN.md](DESIGN.md).** Building something new? Start at its
> "Building a new feature" checklist, then its Tokens tables. Colors and
> their meanings, typography (JetBrains Mono is the only mono face), the
> radius scale, borders/shadows, feedback tiers, motion and the claude.ai
> reference all live there. If anything in this file or a skill disagrees
> with DESIGN.md, DESIGN.md wins — fix the other file. Token values live in
> `src/index.css`; never hardcode hex.

### Primitives

`src/components/ui/` is the design-system layer. **Always reach for these
primitives before hand-rolling — they encode the coherency rules.** Tests live
in `src/__tests__/<Name>.test.jsx` (each new primitive also renders in `data-theme="dark"` via `uiDarkTheme.jsx`), plus `uiImportGraph.test.js` (no store / `lib/env` in `ui/`). (The
button/input/menu/ghost-button decision mockups were pruned 2026-07-24; the
rules they encoded live on in this file and the components themselves.)

| Primitive  | API surface                                                       |
|------------|-------------------------------------------------------------------|
| `Avatar`   | `name`, `size` (xs/sm/md/lg), `ringed`, `ringColor`. Hash-derived color. |
| `ProfilePicture` | `picture` (`{style, seed, colour}`), `size` (px), `ringed`, `ringColor`. A frozen generative drawing (33 styles, `ui/profilePicture/`); null for one it can't draw. Private: only you see yours, via `PersonAvatar`; teammates stay on `Avatar`. |
| `Button`   | `variant` (primary/secondary/ghost/destructive — no lime accent, see Coherency Rules), `size` (xs — 24px, the board composer's row; sm/md — 28px, lg/xl — 40px, marketing cta/marketing/nav, icon-{xs,sm,md,lg}), `loading`, `loadingText`, `asChild` (Slot pattern). Defaults to `type="button"`. |
| `Input`    | `error`, `variant` (default / filled — 28px `--fill-field` fill, settings and dialog fields / large — 40px filled, a dialog's primary name field / bordered — 36px white bordered field, pre-sign-in pages only), `leadingIcon`, `wrapperClassName`. Blue focus border + halo. |
| `Modal`    | `open`, `onClose`, `contentClassName`. Portal, focus trap, body scroll lock, stacked-modal aware (only topmost responds to Escape). Suppresses stale `:focus-visible` on trigger after mouse-driven close. |
| `Popover`  | `open`, `onOpenChange`, `placement` (bottom-start/bottom-end/top-start/top-end), `panel`, `panelRole` (default `dialog`), `closeOnEscape`, `closeOnOutsideClick`, `motion` (`instant` default — no animation, as claude.ai's menus / `dropdown` — the marketing nav only). |
| `Menu`     | Wraps `Popover`. Sub-components: `Menu.Item` (with `icon`, `shortcut`, `destructive`, `selected`, `checkbox`, `description` — opt-in 13px secondary second line), `Menu.Divider`, `Menu.Label`, `Menu.Sub` (`label`, `icon`, `disabled`; hover/click/→ opens, ←/Escape closes only it, flips left at the viewport edge; portalled, so a scrolling parent can't clip it). Panel is `role="menu"`, rows `menuitem` / `menuitemcheckbox` (`checkbox`) / `menuitemradio` (boolean `selected`); `panelRole="dialog"` for a panel that isn't a menu. Menu panels get the ARIA keyboard pattern (`ui/menuKeys.js`: ↑↓ Home End, keyboard open focuses the first row, Escape/Tab return to the trigger). |
| `Tooltip`  | `content`, `placement`, `delay` (default 400ms, claude.ai), `disabled`. Wraps a single child. |
| `Skeleton` | `variant` (block/line/circle/pill), `tone` (default/ai), `width`, `height`. |
| `SegmentedControl` | `options` (`[{value, label?, icon?, ariaLabel?}]`), `value`, `onChange`, `ariaLabel`. Radiogroup semantics, sliding thumb. |
| `EmptyState` / `NotFoundState` / `Calendar` / `FilterPill` / `Spinner` | Empty and not-found screens, month picker, dropdown trigger, route loading. |
| `InlineNotice` | The persistent tier of the feedback grammar (claude.ai's banner): no fill, 1px `--border-default`, 12px radius, 14px sans in `--text-secondary`, 16px icon tinted by variant. `variant` (info/error/warn/danger/success), `icon` (node or `false`), `action` (node, e.g. Retry), `onDismiss`. Errors/danger get `role="alert"`. |
| `FieldError`   | Field tier: one input's validation line, 13px sans in `--text-danger`, no icon; pairs with `Input error` (whose red border survives focus). Self-guards on falsy children. |
| `Textarea` | `variant` (default / filled — Input's 14px `--fill-field` field / bare — inline editors), `error`, `autoGrow`. forwardRef. |
| `Select` | `value`, `onValueChange`, `options` (`[{value,label}]`), `placeholder`, `disabled`. Filled-Input trigger + `Menu` list; select-only combobox keyboard (Enter/Space/arrows/Home/End, Escape closes the list only). |
| `Checkbox` | `checked`, `onCheckedChange`, `disabled`, `label?` (node), `labelClassName`, `id`. 16px, 6px radius, accent blue + white tick when checked; `role="checkbox"`, Space toggles. |
| `Switch` | `checked`, `onCheckedChange`, `disabled`, `label?`. 32×18, accent blue when on; `role="switch"`. |
| `Field` | `label`, `htmlFor`, `help`, `error`, one child control. 13px w500 label, 12px help, `FieldError`; wires `aria-describedby` / `aria-invalid`. |
| `Kbd` | One key chip: 22px `--fill-secondary`, 6px, 12px sans. |
| `Badge` | `tone` (neutral / accent / current — mauve-cream, "you are here"). 18px pill, 11px w500. |
| `ListRow` | `icon?`, `title`, `description?`, `trailing?`, `onClick?`, `selected?`. 32px row, ghost hover, mauve-cream selected. |
| `Card` | `variant` (surface / raised / outline), `padding` (sm / md / lg = `--pad-md/lg/xl`), `as`. 12px radius. Not the kanban card. |
| `Stack` / `Row` | `gap` (xs…xl = `--gap-*`), `as`. Column / centred row. |
| `Tabs` | `value`, `onValueChange`, `items` (`[{value,label,count?}]`), `ariaLabel`. claude.ai underline tabs: 28px, 2px ink underline under the label; tablist, roving tabindex, ←/→ (wrap), Home/End. |
| `Progress` | `value`, `max` (100), `tone` (neutral/warning/danger), `size` (sm 4px / md 8px), `label?` (13px secondary, becomes `aria-valuetext`). `role="progressbar"`; name it with `aria-label`. |
| `Breadcrumb` | `items` (`[{label, to?, href?, onClick?}]` — `to` is a router `Link`), `trailing?` (the ⋯ menu). `nav` + `ol`; earlier crumbs secondary, "/" secondary, last crumb primary `aria-current="page"`. |
| `CodeBlock` | `code`, `language?`. 12px-radius card, language + ghost copy button (Copy → Check for `COPY_FEEDBACK_MS`, error toast on failure), 13px mono body. Also exports `INLINE_CODE` (class string for inline `<code>`). |
| `ColorSwatches` | `options` (`[{value, color, label, tooltip?}]`), `value`, `onChange`, `ariaLabel`. Every colour picker: 24px dots, the chosen one a 1px `--ink` outline 2px out (blue while focused); toggle buttons (`aria-pressed`) in a labelled group. |
| `ScrollToLatest` | `visible`, `onClick`, `label` ('Jump to latest'). 36px round floating button, fades on overlay tokens (reduced-motion aware). Presentational: the caller observes scroll and positions it. |

### Other shared helpers

- `src/utils/formatting.js` — `LABEL_BG`, `LABEL_BG_QUIET`, `PRIORITY_DOT`, `AVATAR_COLORS` exported as Tailwind class strings (not components). Use these instead of hand-coding label/priority colors.
- `src/utils/toast.js` — `showToast.{success|error|delete|archive|restore|info|warn|overdue|undoable}`. Powered by `react-hot-toast`. Configured globally as `<Toaster position="top-center">` in `App.jsx`. Style (claude.ai, 2026-12-09): one neutral card for every kind — `--surface-popover`, 1px `--border-default`, `--shadow-overlay`, 12px radius, 14px sans, 420px. Meaning lives only in the icon's colour: `--text-danger` (error, delete — delete carries Undo), `--text-warning` (warn, overdue, offline), `--text-primary` otherwise. **Never roll your own toast — always import this helper.** `showToast.undoable(msg, onUndo)` is the receipt with an Undo action (composer runs). `showToast.offline(msg)` returns a persistent (duration ∞) toast with a pulse dot for connectivity state; pair with `showToast.dismiss(id)`. Persistent errors use `InlineNotice`; one field's error uses `FieldError`. Full rules: DESIGN.md §6.
- `src/utils/cn.js` — `cn(...classes)`: joins class names (strings, falsy, arrays) through `tailwind-merge`, taught Kolumn's @theme (text roles, radius steps, `h-control*`/`bar`, shadows, easings), so a caller's `py-0` really replaces a primitive's `py-16` and `text-body` + `text-[var(--text-primary)]` both survive. Every `ui/` primitive merges `className` with it; its scale lists must match `@theme` exactly (`cnThemeSync.test.js` fails otherwise).
- `src/hooks/useKeyboardShortcuts.js`, `src/hooks/useAppData.js`, `src/hooks/useBoardDnd.js` — extracted hooks. Prefer these over reinventing.

## Coherency Rules

These are the rules that make the app feel like one app. Don't violate them
without a deliberate reason discussed with the user.

- **Icons: Phosphor only.** `@phosphor-icons/react` is canonical. `IconContext` in `App.jsx` sets `ICON_DEFAULTS` (regular weight, 20px; `src/constants/icons.js`); 20 in buttons, menu items and the settings nav, 16 for other in-row icons, never muted/faint as an icon colour (DESIGN.md §5, `iconRules.test.js`). `DynamicIcon` has a `LEGACY_ICON_REMAP` table that translates old lucide-style names persisted in DB rows — leave it in place, do not extend it.
- **Visual rules (color meanings, buttons, inputs, modals, toasts, radius, shadows) live in [DESIGN.md](DESIGN.md).** Summary: tokens only, neutrals = Claude structure with Kolumn warmth (opaque surfaces, translucent text/borders/fills), ink = affirmative on primary buttons only, blue = focus/link, red = destructive, copper = failure, honey = warning, lime = success state (never a button), mauve-cream = selected/current (never converges with blue focus); radius follows the DESIGN.md Tokens → Radius table (6/8/10/12/16/20/24, which mirror claude.ai, plus the owner-kept 9.6 `rounded-auth`, 14 `rounded-menu`, 18 `rounded-bubble` and 32 `rounded-panel`, each allowed only where that table says).
- **Motion: tokens + `transform`/`opacity` only (2026-07-28 motion pass).** Durations/easings live as `--dur-*`/`--ease-*` tokens in `@theme`; JS deferred-unmount timers mirror them via `src/constants/motion.js` (`OVERLAY_EXIT_MS`/`MODAL_EXIT_MS`) — keep the pair in sync. `Modal` animates via `data-state`/`data-animated` (opt out with `animated={false}` for bespoke animation, e.g. IconPicker's phone sheet). Reduced motion is two-trigger: OS `prefers-reduced-motion` + the Settings → Accessibility `motion` preference stamped as `data-motion` on `<html>` (`src/utils/motion.js`); every new keyframe/animation class must be added to BOTH selector lists in index.css's reduced-motion guard, and JS-driven animation (sprite loops, dnd drop) must consult `useReducedMotion()`.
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

### Project (`projects` table; store is camelCase)
```
id, ownerId, name, goal, instructions, archivedAt, createdAt, updatedAt
```
Boards carry `project_id` (nullable) and their own `instructions`. Files hang off a
project or a board via `context_files`. Sharing is derived: you see a project if you
own it or are a member of any of its boards; only the owner edits.

**A chat's place.** `chat_threads` has `board_id` *or* `project_id` *or* neither,
never both (store: `boardId` / `projectId`; `createConversation(title, { boardId, projectId })`
throws on both). Select with `chatPlace.js`.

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
**Known debt:** deleting a project, board or account removes its `context_files` rows but not the objects in the `context-files` storage bucket.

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
- `check_chat_thread_place` rejects a thread with both `board_id` and `project_id`.

**Projects** (`2026-12-11-projects.sql`, in `schema.sql`): `projects` (owner-only
edit), `context_files` (one scope: project or board, ≤ 30 MB) and the private
`context-files` storage bucket. New columns: `boards.project_id`,
`boards.instructions`, `profiles.project_instructions` ("Every project uses"),
`chat_threads.board_id` / `project_id` (both `on delete set null`).
**Board archive** (`2026-12-15-board-archive.sql`): `boards.archived_at`.
`boardStore` keeps archived boards in `archivedBoards`, apart from `boards`
(with no columns or cards loaded), so every list leaves them out without a
filter; `archiveBoard` / `restoreBoard` / `deleteArchivedBoard` move them.
The chat edge function's context still includes archived boards (AI parked).
`can_see_project(p)` and `get_my_visible_board_ids()` are `security definer` helpers
the RLS policies use. Stored instructions/files are not sent to Claude yet.
**Agent sessions** (`2026-12-15-agent-sessions.sql`, `-guard.sql`,
`-recount-lock.sql`; in `schema.sql`): `agent_keys` (owner-only RLS; name,
prefix, `secret_hash`, `last_used_at`, `revoked_at`, a per-minute rate window)
and `agent_sessions` (owner reads, updates and deletes; rows are inserted only
by the edge function; tool, title, status `working | done | stopped`,
`now_doing`, `waiting_for`, `needs_you_count`, `project_id`, `key_id`,
`ended_at`; in the realtime publication). New columns:
`boards.agent_session_id`, `columns.agent_role`, `cards.agent_note`,
`cards.agent_needs_you`. Functions (service role only): `agent_use_key(hash)`
(checks a key, counts the call), `agent_next_task_numbers(board, n)` (reserves
a block of task numbers). Triggers: `check_board_agent_session` (a board's
session must belong to the board's owner) and the `agent_recount_needs_you_*`
family on cards (insert, delete, flag, move, archive) and boards (archive,
re-parent, delete), which locks the session rows, then recounts.

RLS: users see boards they're members of. Notes are private per user. Workspaces
have member-based RLS.

Migrations live in `supabase/migrations/`. `supabase/schema.sql` was
regenerated/patched on 2026-07-20 and is again the **authoritative** canonical
full schema — treat it as the source of truth.

## Conventions

- **Commits**: conventional with scope — `feat(ai):`, `fix(chat):`, `style(ai):`, `refactor(board):`, `docs:`.
- **Plans / specs**: `docs/superpowers/{plans,specs}/YYYY-MM-DD-<topic>.md`. Use the superpowers skills (`brainstorming` → `writing-plans` → `executing-plans`) for non-trivial work.
- **Verifying changes**: `npm run build` for type/syntax sanity, `npm run test` for behavior, `npm run lint` for style.
- **UI changes**: open the dev server in a browser and exercise the feature, including edge cases. Don't claim "done" without seeing it run.
- **Edge-function changes**: deploy with `supabase functions deploy chat` (or use the Supabase MCP `deploy_edge_function`) and tail logs with `supabase functions logs chat` while exercising the chat in a browser. Type-checking with `deno check supabase/functions/chat/index.ts` catches most edge-function bugs before deploy.
- **Anthropic API questions** (caching semantics, model IDs, tool-use protocol, extended thinking, batch): use the `claude-api` skill to fetch current docs. Don't go by memory — the API surface changes.
- **Marketing pages.** Every public marketing route is an entry in `src/content/marketing-routes.js` (path, title, description, JSON-LD, lazy component). The registry drives routing, head tags, the nav dead-link test, the sitemap and prerendering. Nav/footer links live in `src/content/marketing-nav.js` and may only point at registered routes. Pricing numbers live only in `src/content/pricing.js`; `tier.ts`'s free limit is pinned to it by test. Production uses `node scripts/serve-prod.mjs` (not `serve -s`) because `-s` prepends an unconditional rewrite that bypasses file-existence checks, making prerendered pages unreachable; `serve-prod.mjs` uses the same `serve-handler` library (so security headers from `public/serve.json` still apply) but only applies the SPA fallback for paths with no real file, and that fallback is `dist/app-shell.html` (the untouched template `scripts/prerender.mjs` saves before writing the landing page over `dist/index.html`) — never `/index.html`, or every app-route refresh paints the landing page first. `npm run build` runs three phases: client build, an SSR build of `src/prerender-entry.jsx` into `dist-ssr/`, and `scripts/prerender.mjs` which writes static HTML per route plus `sitemap.xml` and `robots.txt`. The prerender pipeline must keep two constraints: the server-side render resolves each route's module directly via a `load` factory while the browser keeps `lazy()` for code-splitting, and it passes `progressiveChunkSize: Infinity` so page content inlines directly instead of deferring to segments. Nothing in the prerender entry's static import graph may touch `src/lib/env.js` (it throws without Supabase env vars during the Node build phase; `src/__tests__/prerenderEnv.test.js` walks the graph and renders with the vars unset) — that is why `initObservability(env)` takes its keys from `main.jsx` instead of importing `env.js`, and why `src/components/marketing/useMarketingUser.js` reads the auth store through a dynamic `import()` inside an effect rather than a static import.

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
- `settingsStore` is the only store that persists locally (sidebar, theme, font, composer `userTools` / `composerScope` / `composerMode` / `composerHidden`, `pins` — an ordered `[{ kind: 'project'|'board', id }]` that replaced `favoriteBoards`). All other state lives in Supabase. Theme is `'system' | 'light' | 'dark'`; a persisted legacy `'default'` value migrates to `'light'`.
- Realtime is wired but uses last-write-wins; expect transient flicker on simultaneous edits.
- Sentry + PostHog are wired in production; check `src/utils/logger.js` before adding ad-hoc `console.error`.
