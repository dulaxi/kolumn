# Design Debt Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Clear DESIGN.md §11 Known debt: close guard holes, remove rule-breaking leftovers, fix under-the-hood bugs, and build the owner's taste picks.

**Architecture:** Guards live in `src/__tests__/designSystemScan.js` + `designSystemGuards.test.js` with the count-based `designSystemAllowList.js`. Tokens live in `src/index.css`; DESIGN.md's Tokens section is canonical. `npm run visual` (scripts/visual.mjs) pins the catalog at 0 px.

**Tech Stack:** React 19, Vite 7, Tailwind v4 (`@theme`), Vitest, playwright-core (channel chrome), new dep `tailwind-merge`.

**Spec:** `docs/superpowers/specs/2026-12-10-design-debt-design.md`

## Global Constraints

- Groups 1–3 make no visible change: `npm run visual` = 0 differing pixels in both themes; each touched screen gets a before/after image in `docs/design-sheets/parity/debt-*.png` (fonts must load — worktree dev server needs `server.fs.allow` for the parent checkout via a temporary, uncommitted config).
- Values move onto tokens at their current value. Unifying values is a pick (Task 1), never a quiet change.
- Tokens only; any new token in both themes + DESIGN.md Tokens section in the same commit.
- `npm run test`, `npm run lint` (19 warnings baseline, no new), `npm run build` (85 prerendered routes, h1 inside main) pass at every commit.
- AI files (`supabase/functions/chat/`, `src/lib/{aiClient,pillAgentLoop,toolExecutor}.js`, `QuickAddBar.jsx`, chat UI) only receive mechanical renames (e.g. `mergeClassNames` → `cn`).
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never commit `*-E` sed backups or `klay-fm/`.
- Each closed debt item is removed from DESIGN.md §11 (or marked closed) in the commit that closes it.

## Review Focus

1. A new guard that flags legitimate code (dnd-kit transforms in `style`, computed widths, `transition` in JS that isn't CSS) — the guard must stay quiet on today's code apart from counted allow-list entries.
2. `cn()` merging away a class that Kolumn's custom scales rely on (e.g. `text-body` vs `text-[var(--text-primary)]` both being "text-*") — colour and size must not collide.
3. A portalled submenu losing hover-intent, keyboard (ArrowRight/Left, Escape) or click-outside behaviour.
4. Breakpoint tokens changing where the marketing nav switches layout by a pixel.
5. Reduced-motion: every new animation path checked in both reduced-motion selector lists.

---

### Task 1: Group 4 pick sheet (images only, no code)

**Files:** Create `docs/design-sheets/parity/pick-debt-*.png` (not committed).

- [ ] Build current | proposed sheets, light (+ dark for app surfaces), for: Sentient serif on the landing draft tile (keep vs Inter/Clash); `--font-logo` on the dashboard greeting and chat headings (keep vs heading font); QuickAdd scrim 10% vs `--overlay-backdrop` 40%; landing art colours (raw rgba → nearest tokens, full landing before/after); sidebar/picker row hover 75ms vs 60ms (a short frame strip or note — motion); OG share images old vs regenerated (`npm run og` output to a temp dir, not `public/og`). Each row: number, plain question, my pick + one-line reason.

### Task 2: Guard holes (group 1)

**Files:** Modify `src/__tests__/designSystemScan.js`, `designSystemGuards.test.js`, `designSystemAllowList.js`, token tests named in DESIGN.md §11; DESIGN.md.

- [ ] Failing tests first, one per new rule: `.css` files under `src/` outside `@theme`/`:root`/`[data-theme]` token blocks reject raw px font-size/radius/colour; inline `style` objects reject literal padding/margin/gap/fontWeight/transition/animation values; named `leading-*` classes on an element that also has a type role are counted; framer-motion `transition={{ duration: N }}` rejects literals; `href="#abc"` and `rgb(var(--x))` no longer flag; the three token-test gaps (block placement, `size-control*` coverage, `^:root` first-match) are covered.
- [ ] Implement; existing uses go into the allow-list with exact counts and specific reasons.
- [ ] Commit `test(design): close the guard holes`.

### Task 3: Rule-break leftovers (group 2)

**Files:** `src/index.css`, `Sidebar*.jsx`, `Header`/page header, `WorkspaceDropdown.jsx`, `SidebarNav.jsx`, `MarketingNav.jsx`, `Switch.jsx`, board column scroll-fade, `DashboardPage.jsx`, allow-list, DESIGN.md.

- [ ] 45px bar → a spacing/height token used by the three bars; hand-rolled count pills → `Badge` (identical pixels).
- [ ] Motion outside `ui/` → `--dur-*` tokens at today's values (reuse an equal token, else add one).
- [ ] Nav breakpoints 1104 / 834 → named Tailwind breakpoints; the `--mk-nav-h` media query and `DESKTOP_QUERY` mirror them, pinned by a test.
- [ ] Switch thumb in both reduced-motion lists; scroll-fade keeps the edge card's focus ring visible; greeting wraps or truncates on a 360px phone.
- [ ] Before/after images; `npm run visual` 0 px. Commit(s) `fix(ui): …`.

### Task 4: Under the hood (group 3)

**Files:** Create `src/utils/cn.js`; modify the 23 `mergeClassNames` files; `Menu.jsx`; SSR import chain (`ErrorBoundary` → observability → `lib/env.js`); `src/index.css` (`@source not`); DESIGN.md, CLAUDE.md.

- [ ] `cn(...classes)` on `tailwind-merge` with `extendTailwindMerge` for Kolumn's text roles, radius steps, `h-control*`; tests include the workspaces centring case (`py-16` + later `py-0` → `py-0`) and that `text-body` + `text-[var(--text-primary)]` both survive.
- [ ] Replace every copy; delete the copies.
- [ ] `Menu.Item` `role="menuitem"`; `Menu.Sub` renders through a portal with hover-intent, keyboard and click-outside intact (tests).
- [ ] SSR bundle no longer imports `lib/env.js` (test: build the SSR entry without `.env.local` values).
- [ ] `@source not` for `docs/` and `.superpowers/` — the 2 CSS-optimiser warnings disappear.
- [ ] Commits `refactor(ui): one conflict-aware cn()`, `fix(ui): menu roles and portalled submenus`, `fix(build): …`.

### Task 5: Build the owner's picks

- [ ] Implement each Task 1 pick the owner chose; before/after images; update visual baselines only if a pick changes the catalog, in the same commit.

### Task 6: Docs

- [ ] DESIGN.md §11 lists only what is still open; CLAUDE.md Primitives/helpers mention `cn()`. Commit `docs(design): debt cleared`.
