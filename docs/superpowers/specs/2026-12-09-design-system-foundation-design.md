# Design-system foundation — design

Date: 2026-12-09 · Owner-approved direction: "combined" (tokens + components +
token-limited utility classes), modelled on claude.ai's own structure.

## Intent

The owner keeps spending sessions comparing Kolumn to claude.ai by eye and
re-fixing small components. Goal: **a rule set that lives in code**, so a new
feature built from Kolumn's pieces comes out right without re-work, and
anything off-system fails a test instead of relying on someone noticing.
It must **fall into the current look** — this is not a redesign.

## Goals

1. Every visual value a screen can use has a **name**: colour (done), type
   role, radius, control height, spacing, shadow, motion.
2. Values that have no name **do not exist** in the theme (Tailwind's own
   default scales for type and radius are cleared), and free-form values
   (`text-[15px]`, `rounded-[14px]`, raw hex/rgba) fail a test.
3. Every piece that repeats is a **shared component**; the missing ones are
   built and the existing duplicates replaced.
4. claude.ai's small global details ("Easter eggs") that Kolumn lacks are
   offered to the owner and the picked ones adopted.
5. One **catalog page** shows every token and component in both themes;
   **screenshot tests** catch an unintended change to it.
6. DESIGN.md opens with a **"Building a new feature" checklist**.

## Non-goals

- No redesign. Existing values map onto names; only stray values move, and
  only after the owner picks on a sheet.
- No rewrite of existing screens onto new layout components (`Stack`,
  `Text`). They are available to new code; old screens change only where a
  class rename or a duplicate-component swap is mechanical.
- No JSON token build tool (Style Dictionary), no ESLint plugin, no
  Storybook. Tokens stay CSS variables in `src/index.css`; rules stay vitest
  guard tests (the project's existing pattern); the catalog page replaces
  Storybook. A JSON export can be added later without changing the system.
- Marketing pages keep their own fluid display sizes (they are tokens
  already, renamed only).
- AI files (`supabase/functions/chat/`, `aiClient`, `pillAgentLoop`,
  `toolExecutor`, `QuickAddBar`) are touched only for mechanical class
  renames.
- Klay sprite art is frozen.

## Anti-goals

- A system that looks different from today on first build.
- A guard that a feature can satisfy by `style={{ fontSize: 15 }}`: inline
  `style` with literal sizes/colours is covered by the same guards.
- Tokens nobody uses (no 35-step colour ramps "because claude.ai has them").

## Constraints

- Tailwind v4 `@theme` in `src/index.css`; no `tailwind.config.js`.
- Tokens only; light + dark; marketing light-only; mauve-cream is fixed.
- Prerender graph must not import `src/lib/env.js` — new components used by
  marketing pages may not import stores.
- DESIGN.md is canonical: every decision lands there first.
- Every visible change is shown to the owner (current | proposed, both
  themes, image) before code; the owner picks.

## Approaches (decided)

| | What | Trade-off | Picked |
|---|---|---|---|
| A | Lock the existing theme + guard tests | Fast, but stops at classes | folded in |
| B | Token toolchain (Style Dictionary, ESLint plugin, Storybook) | Industry setup, three new tools, Tailwind v4 plugin support patchy | token **layer** adopted, tools not |
| C | Components for everything | Most consistent; alone it rewrites every screen and blocks new ideas | components for **repeated pieces** adopted |
| **Combined** | Role-named tokens + shared components + utilities limited to tokens | What claude.ai visibly does (1,093 `--cds-*` vars, `cds-btn-*` component classes, Tailwind on top) | **owner's pick, 2026-12-09** |

## The design

### 1. Tokens (all in `src/index.css` `@theme`)

**Type roles** — named by job, each carrying size + line height (+ weight
where the role fixes one). Kolumn keeps the line heights it uses today;
claude.ai's measured values are the reference, not a forced change.

| Class | Size / leading | Replaces (today) | claude.ai role |
|---|---|---|---|
| `text-micro` | 11 / 16 | `text-[11px]` | — (Kolumn badges) |
| `text-caption` | 12 / 16 | `text-xs`, `text-[12px]` | caption 12/17 |
| `text-footnote` | 13 / 18 | `text-[13px]` | footnote 13/17 |
| `text-body` | 14 / 20 | `text-sm`, `text-[14px]` | body 14/20 |
| `text-prose` | 15 / 22 | `text-[15px]` | prose 15/21 |
| `text-reading` | 16 / 24 | `text-base`, `text-[16px]` | (assistant reply) |
| `text-heading` | 20 / 28 | `text-xl` | title 22/28 |
| `text-page-title` | 24 / 32 | `text-2xl`, `text-[24px]` | page-title 24/32 |
| `text-hero` | 32 / 40 | `text-[32px]` | display 28/36 |

Marketing's existing fluid tokens are renamed with an `mk-` prefix
(`text-mk-display`, `-title`, `-article`, `-section`, `-lead`, `-copy`) so
the app roles can use plain names. Tailwind's default `--text-*` namespace
is cleared (`--text-*: initial;`), so `text-sm` etc. stop existing. Any size
in use that is not in the table (9, 10, 17, 18, 19, 21, 22, 26, 28, 30, 36,
40, 48) goes on a **pick sheet**: map to the nearest role, or the owner
adds a role. Avatar initials (9–10px) stay as the one documented exception,
owned by `Avatar`.

**Radius** — Tailwind's `--radius-*` namespace is cleared and redefined
with **the step names already in use keeping their current values**, so
nothing moves: `rounded-md` 6 · `rounded-lg` 8 · `rounded-xl` 12 ·
`rounded-2xl` 16 · `rounded-3xl` 24 · `rounded-full`. The two DESIGN.md
steps Tailwind has no name for get one: 10 (today `rounded-[10px]`, the
large field) and 20 (today `rounded-[20px]`) — names are the builder's
call (e.g. `rounded-field`, `rounded-sheet`). `rounded-sm`, `rounded-xs`,
`rounded-4xl` and bare `rounded` (4px, ×7) stop existing. Off-scale values
in use — 14 (×8; claude.ai has a 14px "composer" radius), 18 (chat bubble),
2rem (×14 marketing), 0.6rem (×8), 28, 4, 3, 1px, bare `rounded` — go on
the pick sheet.

**Control heights** — `--h-control-xs` 24, `--h-control` 28,
`--h-control-lg` 40 (claude.ai's `--cds-h-control*`), used by `Button`,
`Input`, `SegmentedControl`, menu rows and the new components.

**Spacing** — Tailwind's numeric scale stays (it is already a 4px scale
driven by one `--spacing` variable). Added: semantic `--pad-xs…xl`
(6/8/12/16/24) and `--gap-xs…xl` (8/12/16/28/40) for components (claude.ai's
values). Free-form `p-[34px]`-style values fail the guard unless
allow-listed with a reason (e.g. `env(safe-area-inset-*)`).

**Motion, shadow, colour** — existing tokens stay. Added only where the
owner picks a detail that needs one (e.g. a drop-target ring).

### 2. Components (`src/components/ui/`)

New: **`Textarea`**, **`Checkbox`**, **`Switch`**, **`Field`** (label +
control + help text + `FieldError`), **`Kbd`** (one key chip — replaces the
copies in ShortcutsSheet and SearchDialog), **`Badge`** (11px count/label
pill), **`ListRow`** (the 32–53px row pattern of menus, settings and lists),
**`Card`** (surface + radius + padding variants), **`Select`**, and two layout helpers,
**`Stack`** / **`Row`** (gap from the gap tokens). Each: variants by prop,
no store imports, a test file, and a catalog entry.

Existing duplicates (hand-made checkboxes, textareas, key chips) are
swapped to the new components where the swap is mechanical. `Stack`/`Row`
and `Card` are for new code; old screens are not rewritten onto them.

### 3. Guards (vitest, `src/__tests__/designSystemGuards.test.js` family)

Fail on, outside an explicit allow-list (each entry has a reason):
raw hex/rgb/hsl colour in `.jsx/.js`; `text-[Npx]`, `rounded-[…]`,
`leading-[…]`; free-form spacing; inline `style` with literal
`fontSize`/`borderRadius`/colour; a native `<textarea>`, checkbox
`<input>` or `<select>` outside `ui/`. Allow-list starts with: Klay art,
`KolumnLogo` pixels, `constants/colors.js` (palette data), marketing mocks
of third-party apps (Slack, transcript), avatar initials.

### 4. Global details (owner picks first)

A pick sheet shows each live in Kolumn (current | proposed, light + dark):
antialiased text; no synthetic bold/italic; a global `:focus-visible` ring
for any focusable element; no page rubber-band (`overscroll-behavior-y`);
`text-wrap: pretty/balance` on headings and paragraphs; tabular numerals on
changing numbers; scroll-edge fades on scroll lists; sticky-header hairline
that appears on scroll; ~0.5s delayed skeleton/placeholder reveal; message
and greeting arrival; **drag-drop target ring** (inset 2px accent + glow);
shake on invalid; red focus ring on invalid/destructive. Only picked ones
are built; each lands in DESIGN.md.

### 5. Catalog and screenshot tests

`/sandbox/system` (dev-only, permanent like `/sandbox/asset-preview`):
every token (type roles, radius, heights, spacing, shadows, motion,
colours) and every `ui/` component with its variants and states, theme
toggle. `npm run visual` renders it in light and dark with Playwright
(Chrome channel, as the verify skill does) and compares against committed
baselines; an intended change updates the baselines in the same commit.

### 6. DESIGN.md

A **"Building a new feature"** checklist at the top (use these
components → these tokens → never these; how to add a new token). A
**Tokens** reference section listing every role/scale with its value.
CLAUDE.md's primitives table gains the new components.

## Order of work

1. Pick sheet: stray type sizes + off-scale radii (owner picks).
2. Tokens + mechanical migration (classes renamed, looks identical except
   picked strays) + guards. Verified by before/after screenshots.
3. Components + duplicate swaps.
4. Pick sheet: global details → build the picked ones.
5. Catalog page + screenshot tests.
6. DESIGN.md checklist + tokens reference; CLAUDE.md table.

Each step is its own commit on `development` (or a `feat/design-system`
worktree — builder's call); nothing pushed without the owner.

## Settled after the builder check (Claude's calls unless marked)

- **Strays never move without a pick** (owner's standing rule). Step 2
  migrates only values that already have a role/step; strays stay as they
  are, allow-listed by name with the reason "awaiting pick sheet", until
  the owner picks. Global details: only picked ones are built.
- **No name clash.** Colour tokens (`--text-primary` …) live in `:root`,
  not `@theme`, and are always written `text-[var(--text-*)]`; clearing
  `@theme`'s `--text-*` touches only font sizes. Role names avoid every
  colour name (primary, secondary, muted, faint, danger, warning, accent).
- **Guards ship after the migration**, with a small allow-list (strays +
  the art/data files in §3), not a ratchet. Colour classes like
  `text-[var(--text-primary)]` are, of course, allowed — the guard targets
  `text-[<number>px]` only.
- **Roles carry their line height.** Where an element relied on an
  inherited line height, the role may shift it by a pixel or two. Step 2
  shoots before/after of real screens (both themes) and shows the owner
  before committing; any shift the owner dislikes is fixed in the role.
- **Screens covered by before/after:** board, card dialog, chats list,
  chat thread, workspace page, settings (each pane), search, sidebar,
  one Solution page, Pricing. Screenshot tests are local (`npm run
  visual`), not CI; threshold set where font anti-aliasing noise stays
  under it.
- **New components may be used on marketing pages**; they never import
  stores (prerender constraint), and marketing stays light-only.
- **Control heights become spacing tokens** (`--spacing-control-xs/…`) so
  `h-control` utilities exist; `--pad-*`/`--gap-*` are plain variables used
  by components (`Stack`/`Row` take a `gap` prop mapping to them).
- **`Select`** is added to the component list; the app has no native
  `<select>` today, so the guard is preventive.

## Left to the builder

Names for the 10 and 20 radius steps (see §1); exact token variable names beyond those above;
component prop APIs (follow `Button`/`Input` conventions: `variant`,
`size`, `asChild` where useful); the codemod tooling; the screenshot-diff
threshold.
