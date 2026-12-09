# Claude Palette Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move Kolumn's neutral colours onto claude.ai's structure (opaque surfaces, translucent warm-ink text/borders/fills, one secondary grey, blue accent and focus), keep mauve-cream selected and the brand accents, then make icons one language.

**Architecture:** Approach C from the spec. Token *values* change in `src/index.css`, keeping every existing name. A few new tokens are added. Only hover / field / secondary-button / focus / "text-token-as-shape" call sites move. Grep-based guard tests in `src/__tests__/` keep the rules from regressing. A screenshot script gives before/after pairs for the owner.

**Tech Stack:** React 19, Tailwind v4 (`@theme` + CSS vars in `src/index.css`), Vitest, `@phosphor-icons/react`, playwright-core (screenshots, from repo `node_modules`, `channel:'chrome'`).

**Spec:** `docs/superpowers/specs/2026-12-08-claude-palette-design.md`

## Global Constraints

- Work in worktree `.claude/worktrees/claude-palette`, branch `feat/claude-palette` off `development`. Never merge or push; the owner merges after review.
- Tokens only: no hex or rgba literals in components. Every token is defined in both the light (`:root, [data-theme="light"]`) and dark (`[data-theme="dark"]`) blocks, unless it is theme-stable by design.
- Exact values come from the spec's "The palette (exact values)" table and its "Settled after the builder check" section. Copy them verbatim.
- Warm ink bases: light `27,27,24`, dark `240,237,232`.
- Unchanged: `--color-mauve-cream` (`#F0E8EB` / `#2E2832`), lime / copper / honey / mauve, `--label-*`, `--toast-*`, `--profile-*`, and Klay (`klayFrozen.test.js` must stay green).
- Parked files are excluded from call-site sweeps and guards: `src/components/chat/**`, `src/pages/ChatPage.jsx`, `src/pages/ChatListPage.jsx`, `src/components/**/QuickAddBar.jsx`, `src/lib/{aiClient,pillAgentLoop,toolExecutor}.js`, `supabase/functions/chat/**`.
- Contrast: `--text-primary` and `--text-secondary` are ≥ 4.5:1 and `--text-faint` is ≥ 3:1 on every opaque surface (page, sidebar, card, popover, raised), in both themes. If a value fails, raise its alpha in 0.01 steps until it passes. Record the change as a `Ruling:` in the ledger.
- Commits are conventional with scope (`style(theme):`, `refactor(ui):`, `docs:`) and end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- `npm run lint`, `npm run test` and `npm run build` pass at the end of every task.

## Review Focus

1. **A translucent token painting a shape over colour** (a text token used as `bg-`/`border-`/dot over mauve-cream, lime or a label) should look like the solid ink it was. Pinned by the guard in Task 3.
2. **Focus vs selected on the same element** (a focused, selected sidebar row) should show a blue ring over the mauve-cream fill, never a mauve-ish ring. Checked in Task 6's screenshots (sidebar row focused via keyboard).
3. **Sticky or overlapping surfaces** (sticky column headers, board header, modal footers) must stay opaque, so cards never show through. Pinned in Task 2: `--surface-raised`, `--surface-hover`, `--surface-card`, `--surface-popover` and `--surface-sidebar` must parse as opaque.
4. **Dark-mode placeholder/faint text** on `#22211F` should still be readable. Pinned by Task 2's contrast test.
5. **Marketing pages (always light)** should pick up the new neutrals with no cream bands left. Pinned in Task 2 (`--color-cream` values) and seen in Task 6's landing/pricing shots.

---

### Task 1: Worktree and baseline screenshots

**Files:**
- Create: `.superpowers/palette/shots.mjs` (git-ignored; not committed)
- Output: `.superpowers/palette/before/*.png`

**Interfaces:**
- Produces: `node .superpowers/palette/shots.mjs <outDir>` writes `<surface>-<viewport>-<theme>.png` for the matrix below. Task 6 runs it again with `after`.

- [ ] **Step 1:** Create the worktree with `git worktree add .claude/worktrees/claude-palette -b feat/claude-palette development`, run `npm ci` inside it, and start the dev server there (`npm run dev`, port 5173; stop any other server on 5173 first).
- [ ] **Step 2: Write `shots.mjs`.** Follow `.claude/skills/verify/SKILL.md` for minting the user:
  - sign up a throwaway `verify-<ts>@example.com`;
  - PATCH the profile's `onboarded_at`, `terms_accepted_at` and `role`;
  - inject `sb-<ref>-auth-token` into localStorage;
  - set the theme through the `kolumn-settings` localStorage key, with `colorScheme` as a fallback.

  Seed one board with three columns and four cards (one with a label, a checklist and a due date), so board shots have content.

  **Matrix** (`deviceScaleFactor: 1`, wait for network idle plus 1.5s):
  - Viewports: phone 390×844, tablet 820×1180, laptop 1280×800.
  - Board (`/boards`): all three viewports, light and dark.
  - Laptop only, light and dark:
    - `/dashboard`
    - card detail (click the first card)
    - settings modal (`/settings`)
    - `/workspace`
    - `/plans`
    - `/onboarding?step=plan`
    - search (⌘K)
    - notifications popover
    - board menu open
    - a sidebar row focused with Tab, then pressing Tab until the first board row has focus
  - Light only: `/` and `/pricing`.
- [ ] **Step 3:** Run `node .superpowers/palette/shots.mjs before`. Expect about 30 PNGs in `.superpowers/palette/before/`. Open three of them to confirm the content rendered: not blank, no login screen.
- [ ] **Step 4:** Commit nothing; this task only sets up the worktree and the baseline.

### Task 2: Palette tokens

**Files:**
- Modify: `src/index.css` (the `@theme` `--color-*` block around line 38, light block around 116, dark blocks around 225 and 286)
- Create: `src/__tests__/paletteTokens.test.js`

**Interfaces:**
- Produces (new tokens, both themes):
  - `--surface-popover`, `--text-disabled`
  - `--fill-ghost-hover`, `--fill-field`, `--fill-secondary`, `--fill-secondary-hover`
  - `--tooltip-bg`, `--tooltip-fg`
  - `--text-accent`, `--fill-accent`, `--focus-halo`
  - `--text-danger`, `--text-warning`
  - `--ink`, `--ink-soft`

  Changed values: `--surface-*`, `--text-*`, `--border-*`, `--color-sand`, `--color-mist`, `--color-cream`, `--color-cream-dark`, `--color-red`, `--btn-primary-*`.

- [ ] **Step 1: Write the failing test** `paletteTokens.test.js`. It reads `src/index.css` as text. A helper `tok(theme, name)` returns the token's value: the last declaration inside `:root, [data-theme="light"]` (falling back to `@theme`) for light, and the last one inside any `[data-theme="dark"]` block for dark. Tests:
  - `light and dark values match the spec`: a table of `[name, light, dark]` from the spec's palette table, compared with whitespace and case normalised. It includes `--color-red` `#C83839`/`#DC3C3D`, `--color-cream` `#F1F0EE`/`#292825`, `--color-cream-dark` `#EBEAE8`/`#2C2B28`, `--ink` `#1B1B18`/`#E8E5E0`, `--ink-soft` `#5C5C57`/`#B0ADA7`, `--color-mauve-cream` `#F0E8EB`/`#2E2832`, and `--focus-halo` `0 0 6px 1px rgba(37,125,224,.12)` in both themes.
  - `opaque surfaces stay opaque`: in both themes, `--surface-page`, `--surface-board`, `--surface-sidebar`, `--surface-card`, `--surface-popover`, `--surface-raised` and `--surface-hover` are 6-digit hex.
  - `text contrast`: alpha-composite `--text-primary`, `--text-secondary` and `--text-faint` over each opaque surface above, then compute WCAG contrast. Primary and secondary must be ≥ 4.5 and faint ≥ 3, in both themes.
  - `toasts untouched`: `--toast-delete-bg` is `#B53333` and `--toast-paper` is `#FAF8F6`.
- [ ] **Step 2:** Run `npx vitest run src/__tests__/paletteTokens.test.js`. It should FAIL on values.
- [ ] **Step 3:** Change the values and add the tokens in `src/index.css`.
  - `--text-muted` gets the same value as `--text-secondary` in each theme.
  - `--border-focus` becomes `#257DE0` in both themes.
  - Comments in the file that cite old contrast numbers are updated or removed.
- [ ] **Step 4:** Run the test again. PASS. If contrast fails, apply the alpha rule from Global Constraints.
- [ ] **Step 5:** Run `npm run test` (full suite) and `npm run build`. Expect PASS.
- [ ] **Step 6:** Commit `style(theme): Claude palette values with Kolumn warmth`.

### Task 3: Primitives and call sites onto the new fills

**Files:**
- Modify: `src/components/ui/{Button,Input,Menu,Tooltip,SegmentedControl,Modal,Popover}.jsx` as needed; call sites across `src/` (excluding parked files)
- Create: `src/__tests__/paletteUsage.test.js`
- Test: existing `Button/Input/Menu/Tooltip/SegmentedControl.test.jsx`

**Interfaces:**
- Consumes: Task 2's tokens.

- [ ] **Step 1: Write the failing guard** `paletteUsage.test.js`. It walks `src/**/*.{js,jsx}`, skipping parked files and `__tests__`, and asserts zero matches for each pattern, listing file:line on failure:
  - `/(?:bg|border|fill|stroke|ring|outline|divide)-\[var\(--text-(primary|secondary|muted|faint)\)\]/`: use `--ink`/`--ink-soft`.
  - `/bg-\[var\(--color-(sand|mist)\)\]/`: use `--surface-raised`.
  - `/hover:bg-\[var\(--surface-hover\)\]/`: use `--fill-ghost-hover`.
  - `/--label-blue-text/` outside `src/utils/formatting.js` and label components: use `--text-accent`.
  - `/text-\[var\(--color-red\)\]/`: use `--text-danger`.
- [ ] **Step 2:** Run it. It should FAIL with the list of offending sites.
- [ ] **Step 3:** Move the primitives first:
  - Button ghost hover → `--fill-ghost-hover`.
  - Button secondary → `--fill-secondary` / `--fill-secondary-hover`.
  - Button focus-visible → `outline-[var(--fill-accent)]` plus `shadow-[var(--focus-halo)]`.
  - Input focus → `border-[var(--fill-accent)]` plus `shadow-[var(--focus-halo)]`.
  - Input `filled` variant → `bg-[var(--fill-field)]`.
  - Menu.Item hover → `--fill-ghost-hover`. Its `selected` stays `--color-mauve-cream`.
  - Tooltip → `--tooltip-bg` / `--tooltip-fg`.
  - The global `:focus-visible` rule in `index.css`, if present → `--fill-accent`.

  Then fix every remaining guard hit at its call site. A `--surface-hover` used as a non-hover opaque fill stays as it is.
- [ ] **Step 4:** Update any assertion in the primitive tests that pinned old class strings, to the new ones. Do not delete tests.
- [ ] **Step 5:** Run `npm run test`, `npm run lint` and `npm run build`. Expect PASS.
- [ ] **Step 6:** Commit `refactor(ui): hover, field, focus and accent onto Claude fill tokens`.

### Task 4: Icon language

**Files:**
- Modify: `src/App.jsx` (wrap the tree in Phosphor `IconContext.Provider value={{ weight: 'regular', size: 20 }}`); icon call sites across product UI
- Create: `src/__tests__/iconRules.test.js`

- [ ] **Step 1: Write the failing guard** `iconRules.test.js`. It scans `src/**/*.jsx`, excluding parked files, `src/components/marketing/**`, `src/pages/marketing/**`, `src/pages/LandingPage.jsx`, `src/pages/BlogPostPage.jsx` and `src/components/klay/**`, and asserts:
  - no `weight="(bold|duotone|light)"`;
  - no `size={N}` where N ∈ {11, 12, 13, 14, 18, 22, 24, 28, 56};
  - no line that has both `size=` and `text-[var(--text-(muted|faint))]` (icon coloured muted/faint).
  - A separate test renders `<App/>`-level `IconContext` and checks `weight` is `regular` and `size` is `20`, either by importing the provider value from a small exported constant `ICON_DEFAULTS` in `src/constants/icons.js` or by rendering a Phosphor icon inside it and checking the svg width.
- [ ] **Step 2:** Run it. It should FAIL with offending sites.
- [ ] **Step 3: Fix the sites.**
  - Weights → `regular`. Keep `fill` only for the toggled-on states and brand marks the spec names.
  - Sizes snap: 11–14 → 16; 18 and 22 → 20; 24 and 28 → 20 in chrome, or 32 for display icons; 56 → 48.
  - Muted/faint icon colours → `--text-secondary` for meta and trailing icons. Otherwise remove the class so the icon inherits `--text-primary`.
  - Remove `size={20}` / `weight="regular"` props that now just repeat the context default.
- [ ] **Step 4:** Run `npm run test`, `npm run lint` and `npm run build`. Expect PASS.
- [ ] **Step 5:** Commit `style(ui): one icon language — regular weight, 16/20 sizes, ink colours`.

### Task 5: DESIGN.md and CLAUDE.md

**Files:**
- Modify: `DESIGN.md` §0, §1, §4, §5, §11; `CLAUDE.md` (Coherency Rules summary line, `Input` row in the primitives table)

- [ ] **Step 1: DESIGN.md.**
  - §0: neutrals now follow claude.ai's measured `cds` system (2026-12-08). Kolumn keeps its brand accents and mauve-cream selected.
  - §1: the spec's palette table and the role meanings. Accent is blue for links and focus; ink is affirmative on primary buttons only.
  - §4: borders are translucent; the focus ring is 2px `--fill-accent` plus `--focus-halo`.
  - §5: the icon rules from the spec.
  - §11: drop debt this clears; add anything found but not fixed.
  - Bump "Last reconciled" to 2026-12-08.
- [ ] **Step 2: CLAUDE.md.**
  - Update the Coherency Rules visual summary: blue = focus/link, mauve-cream = selected, neutrals = Claude structure with Kolumn warmth.
  - In the `Input` primitive row, change "1px ink focus border" to "blue focus border + halo".
  - Add `IconContext` defaults to the Icons rule.
- [ ] **Step 3:** Commit `docs: DESIGN.md and CLAUDE.md for the Claude palette and icon rules`.

### Task 6: After screenshots and owner review

**Files:**
- Output: `.superpowers/palette/after/*.png`, `.superpowers/palette/compare.html`

- [ ] **Step 1:** Run `node .superpowers/palette/shots.mjs after` in the worktree, with its dev server running.
- [ ] **Step 2:** Write `compare.html`: one row per shot, before | after, image filename as caption, both themes. Open it in the browser pane and check it for regressions:
  - see-through surfaces
  - focus ring on the selected row (Review Focus 2)
  - unreadable text
  - leftover cream bands on `/` and `/pricing`
- [ ] **Step 3:** Fix any regression in the task that owns it, re-run its tests, then re-shoot.
- [ ] **Step 4:** Show the comparison to the owner and stop for their review. Do not merge.
