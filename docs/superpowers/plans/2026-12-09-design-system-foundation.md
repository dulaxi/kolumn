# Design-system foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give every visual value in Kolumn a name, remove the unnamed ones from the theme, add the missing shared components, and enforce it all with tests — without changing how the app looks.

**Architecture:** Tokens live in `src/index.css` `@theme` (Tailwind v4); Tailwind's default `--text-*` and `--radius-*` scales are cleared and replaced by Kolumn's. Repeated pieces become components in `src/components/ui/`. Vitest guard tests reject free-form values. A dev-only `/sandbox/system` catalog plus `npm run visual` screenshot diffs show and protect the whole system.

**Tech Stack:** React 19, Tailwind v4, Vitest + Testing Library, playwright-core (Chrome channel), pngjs + pixelmatch (new devDeps, Task 10 only).

**Spec:** `docs/superpowers/specs/2026-12-09-design-system-foundation-design.md`

## Global Constraints

- No visible change except values the owner picked on a sheet. Strays stay put, allow-listed with reason `"awaiting pick sheet"`, until picked.
- Two **owner gates**: Task 1 and Task 7 end by sending the owner an image and STOPPING until the owner picks. Never pick for the owner.
- Every visible change: before/after image, light + dark (marketing light-only), sent to the owner before commit.
- Tokens only; never hardcode hex. Mauve-cream is fixed. Klay art frozen.
- Components in `src/components/ui/` never import stores or `src/lib/env.js` (prerender constraint).
- AI files (`supabase/functions/chat/`, `src/lib/{aiClient,pillAgentLoop,toolExecutor}.js`, `QuickAddBar.jsx`, chat UI) — mechanical class renames only.
- Each task: `npm run test`, `npm run lint` (25 pre-existing warnings, no new ones), `npm run build` pass before commit. Commit on `development`, message ends `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never push.
- Decisions land in DESIGN.md in the same commit.
- Verify recipe: `.claude/skills/verify/SKILL.md`; scratch dir `/private/tmp/claude-501/s/832429709304/scratchpad/`.

### Type roles (spec §1, exact)

| Class | Size / leading |
|---|---|
| `text-micro` | 11px / 16px |
| `text-caption` | 12px / 16px |
| `text-footnote` | 13px / 18px |
| `text-body` | 14px / 20px |
| `text-prose` | 15px / 22px |
| `text-reading` | 16px / 24px |
| `text-heading` | 20px / 28px |
| `text-page-title` | 24px / 32px |
| `text-hero` | 32px / 40px |

Marketing fluid tokens renamed: `text-display`→`text-mk-display`, `text-title`→`text-mk-title`, `text-article`→`text-mk-article`, `text-section`→`text-mk-section`, `text-lead`→`text-mk-lead`, `text-copy`→`text-mk-copy` (values unchanged).

### Radius (spec §1, exact)

`rounded-md` 6px · `rounded-lg` 8px · `rounded-field` 10px · `rounded-xl` 12px · `rounded-2xl` 16px · `rounded-sheet` 20px · `rounded-3xl` 24px · `rounded-full`. Removed: `rounded-xs`, `rounded-sm`, bare `rounded`, `rounded-4xl`.

### Other tokens

`--spacing-control-xs: 24px`, `--spacing-control: 28px`, `--spacing-control-lg: 40px` (→ `h-control-xs`, `h-control`, `h-control-lg`). `--pad-xs/sm/md/lg/xl: 6/8/12/16/24px`, `--gap-xs/sm/md/lg/xl: 8/12/16/28/40px` (plain vars in `:root`).

## Review Focus

1. **Element that relied on inherited line height** — a role adds its leading; text blocks may shift 1–2px. Task 2's before/after shots of the spec's 10 screens must show it to the owner.
2. **Dark mode of new components** — Checkbox/Switch/Select must read in both themes; each component test renders with `data-theme="dark"` and the catalog shots cover both.
3. **Prerender** — a `ui/` component used on a marketing page must survive `npm run build:prerender`; Task 6 adds an import-graph test that no `ui/` file imports a store or `lib/env`.
4. **Keyboard use of new controls** — Checkbox/Switch toggle with Space, Select opens with Enter/Space and moves with arrows; tests assert it.
5. **Guard false positives** — `text-[var(--text-primary)]` and `rounded-[inherit]` must pass; the guard test includes those as allowed fixtures.

---

### Task 1: Pick sheet — stray type sizes and off-scale radii (OWNER GATE)

**Files:** scratch only; save the final image to `docs/design-sheets/parity/strays-pick.png`.

- [ ] **Step 1:** List every element using a size outside the role table (9, 10, 17, 18, 19, 21, 22, 26, 28, 30, 36, 40, 48px — app and marketing) and every off-scale radius (14px, 18px, 2rem, 0.6rem, 28px, 4px, 3px, 1px, bare `rounded`), with file:line.
- [ ] **Step 2:** For each group, shoot current | proposed (nearest role/step) on the real screen with the verify recipe, light + dark (marketing light only). Avatar initials (9–10px) are the documented exception — show, don't propose.
- [ ] **Step 3:** Compose one numbered sheet; send to owner with SendUserFile; ask per number: map to nearest / keep as new role / leave.
- [ ] **Step 4: STOP.** Record the owner's answers verbatim in the ledger. Tasks 2–3 use them.

### Task 2: Type-role tokens and migration

**Files:** Modify `src/index.css` (`@theme`); all `src/**/*.{jsx,js}` using sizes; Create `scripts/codemods/type-roles.mjs`; Test `src/__tests__/typeRoles.test.js`.

**Interfaces:** Produces the role classes in the table above; consumed by every later task.

- [ ] **Step 1: Write the failing test** `typeRoles.test.js`:
  - parses `src/index.css` `@theme`; expects `--text-*: initial` present and each role with exact size/leading from the table (e.g. `--text-body: 14px`, `--text-body--line-height: 20px`);
  - expects the six `--text-mk-*` tokens with the old values;
  - expects no `src/**` file to contain `text-(xs|sm|base|lg|xl|2xl|3xl|4xl)\b` or `text-(display|title|article|section|lead|copy)\b`.
- [ ] **Step 2:** Run `npx vitest run src/__tests__/typeRoles.test.js` → FAIL.
- [ ] **Step 3:** Add tokens; write the codemod (maps `text-xs`→`text-caption`, `text-sm`→`text-body`, `text-base`→`text-reading`, `text-xl`→`text-heading`, `text-2xl`→`text-page-title`, `text-[11px]`→`text-micro`, `text-[12px]`→`text-caption`, `text-[13px]`→`text-footnote`, `text-[14px]`→`text-body`, `text-[15px]`→`text-prose`, `text-[16px]`→`text-reading`, `text-[20px]`→`text-heading`, `text-[24px]`→`text-page-title`, `text-[32px]`→`text-hero`, marketing names → `mk-`; strays per Task 1 answers). Keep `!` important prefixes and variant prefixes (`sm:`, `md:`) intact. Run it.
- [ ] **Step 4:** Run the test → PASS; full `npm run test`, lint, build.
- [ ] **Step 5:** Before/after shots of the spec's 10 screens (board, card dialog, chats list, chat thread, workspace, every settings pane, search, sidebar, one Solution page, Pricing), light + dark; send to owner; fix any role the owner flags. Then commit `refactor(ui): type roles replace raw text sizes`.

### Task 3: Radius scale and migration

**Files:** `src/index.css`; codemod `scripts/codemods/radius.mjs`; Test `src/__tests__/radiusScale.test.js`.

- [ ] **Step 1: Failing test:** `--radius-*: initial` present; exact radius values from Global Constraints; no `src/**` file uses `rounded-(xs|sm|4xl)\b`, bare `rounded\b(?!-)`, or `rounded(-[trbl]{1,2})?-\[\d`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Tokens + codemod (`rounded-[10px]`→`rounded-field`, `rounded-[20px]`→`rounded-sheet`, `rounded-[6px]`→`rounded-md`, `rounded-[24px]`→`rounded-3xl`, strays per Task 1). Corner-specific forms (`rounded-br-[4px]`) follow the same mapping.
- [ ] **Step 4:** Test PASS; full suite, lint, build; before/after of any screen whose radius changed; commit `refactor(ui): radius scale replaces free-form corners`.

### Task 4: Control heights, pad and gap tokens

**Files:** `src/index.css`; `src/components/ui/{Button,Input,SegmentedControl,Menu}.jsx`; `src/constants/buttonStyles.js`; Test `src/__tests__/controlTokens.test.js`.

- [ ] **Step 1: Failing test:** `Button size="sm"` and default carry `h-control`, `lg`/`xl`/`cta` carry `h-control-lg`; `Input` default + `filled` carry `h-control`, `large` carries `h-control-lg`; `--pad-md` = 12px and `--gap-lg` = 28px exist in `:root`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Swap `h-7`/`h-10` in those primitives for the tokens (values identical). **Step 4:** PASS, suite/lint/build, commit `refactor(ui): control heights are tokens`.

### Task 5: Design-system guards

**Files:** Modify `src/__tests__/designSystemGuards.test.js`; Create `src/__tests__/designSystemAllowList.js` (each entry `{ file, rule, reason }`).

- [ ] **Step 1:** Add tests, each with an "allowed" fixture string and a "rejected" fixture string checked by the same matcher before scanning `src/`:
  - raw colour `#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(` in `.jsx/.js` (not in comments);
  - `text-\[\d`, `leading-\[\d`, `rounded(-…)?-\[\d`, free-form spacing `(p|m|gap|space)[xytrbl]?-\[\d`;
  - inline `style={{` with a literal `fontSize`, `borderRadius`, `lineHeight` or colour;
  - native `<textarea`, `type="checkbox"`, `<select` outside `src/components/ui/`.
  - allowed fixtures: `text-[var(--text-primary)]`, `rounded-[inherit]`, `p-[max(0.5rem,env(safe-area-inset-bottom))]`.
- [ ] **Step 2:** Seed the allow-list: Klay art, `KolumnLogo.jsx`, `constants/colors.js`, LandingPage Slack/transcript mocks, `Avatar.jsx` initials, Task 1 "leave" strays (reason `"owner kept, <date>"`), and the four textarea files + two checkbox files with reason `"swapped in Task 6"`.
- [ ] **Step 3:** Run → PASS. Commit `test(ui): guards reject values outside the design system`.

### Task 6: New components

**Files:** Create in `src/components/ui/`: `Kbd.jsx`, `Badge.jsx`, `Checkbox.jsx`, `Switch.jsx`, `Textarea.jsx`, `Select.jsx`, `Field.jsx`, `ListRow.jsx`, `Card.jsx`, `Stack.jsx` (exports `Stack`, `Row`). Tests `src/__tests__/<Name>.test.jsx` each + `src/__tests__/uiImportGraph.test.js`.

**Interfaces (produce):**
- `Kbd({ children })` — 22px `--fill-secondary` chip, 6px radius, 12px sans secondary (DESIGN.md key-chip rule).
- `Badge({ children, tone: 'neutral'|'accent' })` — 18px pill, `text-micro` w500.
- `Checkbox({ checked, onCheckedChange, disabled, label?, id? })` — 16px box, `rounded-md` (claude.ai uses 5px; nearest step 6), `--fill-accent` when checked, Space toggles, `role="checkbox"` + `aria-checked`.
- `Switch({ checked, onCheckedChange, disabled, label? })` — `role="switch"`, 32×18 track.
- `Textarea({ variant: 'default'|'filled', error, autoGrow, ...props })` — Input's fill/focus/error rules.
- `Select({ value, onValueChange, options: [{value,label}], placeholder, disabled })` — `Input`-filled trigger + `Menu` list; Enter/Space opens, arrows move, Escape closes.
- `Field({ label, htmlFor, help, error, children })` — label 13px w500, help `text-caption` secondary, `FieldError` for error.
- `ListRow({ icon?, title, description?, trailing?, onClick?, selected? })` — 32px min, 8px radius, `--fill-ghost-hover` hover, mauve-cream when selected.
- `Card({ variant: 'surface'|'raised'|'outline', padding: 'sm'|'md'|'lg' })` — `rounded-xl`.
- `Stack({ gap: 'xs'|'sm'|'md'|'lg'|'xl', as })` column; `Row` same, row + `items-center`; gap from `--gap-*`.

- [ ] **Step 1:** For each component, write its test first: renders, variants apply their classes, keyboard behaviour (Checkbox/Switch Space, Select Enter/arrows/Escape), `data-theme="dark"` render has no hardcoded colour. `uiImportGraph.test.js`: no file in `components/ui/` imports from `store/` or `lib/env`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Swap duplicates: `ShortcutsSheet` + `SearchDialog` key chips → `Kbd`; `OnboardingPage` + `UpgradeProPage` checkboxes → `Checkbox`; `WorkspaceCreateModal` + `InlineCardEditor` textareas → `Textarea` (ChatInput, QuickAddBar are AI files — leave, keep allow-listed). Remove the swapped files from the allow-list. Before/after of each swapped screen to owner.
- [ ] **Step 6:** Suite/lint/build; add the new rows to CLAUDE.md's primitives table; commit `feat(ui): checkbox, switch, select, textarea, field, kbd, badge, list row, card, stack`.

### Task 6b: Components from the claude.ai sheet (owner-approved 2026-12-10)

Source: docs/design-sheets/claude-design-system.pdf (side session "Claude.ai design-system sheet + sitemap PDF"), components marked partial/missing. Measured values live in that sheet's build source /private/tmp/claude-501/s/323434676470/scratchpad/cds/build.py (comp(...) entries: Underline tabs, Progress / usage meter, Model picker (two-line menu), Menu (nested submenus), Breadcrumb header, Code block + inline code, icon buttons "jump to latest").

**Files:** Create in `src/components/ui/`: `Tabs.jsx`, `Progress.jsx`, `Breadcrumb.jsx`, `CodeBlock.jsx`, `ScrollToLatest.jsx`; Modify `Menu.jsx` (Item `description` prop; `Menu.Sub` submenu). Tests `src/__tests__/<Name>.test.jsx`; catalog-ready (Task 9 lists every ui/ file).

**Interfaces (produce):**
- `Tabs({ value, onValueChange, items: [{value,label,count?}], ariaLabel })` — underline tabs, `role="tablist"`, arrow keys move, active = text-primary + 2px underline (claude.ai), inactive text-secondary.
- `Progress({ value, max=100, tone: 'neutral'|'warning'|'danger', label?, size: 'sm'|'md' })` — track --fill-secondary, bar --text-primary (neutral); `role="progressbar"` + aria-valuenow/max.
- `Menu.Item description="…"` — second line text-caption secondary (claude.ai model picker); row grows to two lines.
- `Menu.Sub({ label, icon, children })` — opens on hover/ArrowRight, closes on ArrowLeft/Escape, caret-right icon.
- `Breadcrumb({ items: [{label, href?, onClick?}], trailing? })` — "/" separators in text-secondary, last item text-primary, trailing slot for ⋯ menu.
- `CodeBlock({ code, language? })` — header row (language label text-caption + copy Button ghost icon-sm with Copy→Check swap), mono 13 body; inline `code` style exported as constant.
- `ScrollToLatest({ visible, onClick, label='Jump to latest' })` — round 36px floating ghost-surface button with ArrowDown, --shadow-overlay, fades in/out with motion tokens (reduced-motion aware).

- [ ] Step 1: tests first per component (render, variants, keyboard, dark render, a11y roles).
- [ ] Step 2: FAIL → implement → PASS; guards green with no new allow-list entries.
- [ ] Step 3: Adopt where mechanical with no visible change: MarkdownRenderer code blocks → CodeBlock only if it looks the same (else list for owner); otherwise components are for new code.
- [ ] Step 4: Gallery image light+dark to owner; CLAUDE.md primitives table + DESIGN.md entries; suite/lint/build; commit `feat(ui): tabs, progress, breadcrumb, code block, scroll-to-latest, menu descriptions and submenus`.

### Task 7: Pick sheet — claude.ai global details (OWNER GATE)

- [ ] **Step 0:** Also on the sheet (owner-approved 2026-12-10): the 21 subtle rows of the parity audit (/private/tmp/claude-501/s/832429709304/scratchpad/ds/parity/parity.md) and every allow-list entry with reason "violation — fix pending owner pick" (Task 5), grouped by value.
- [ ] **Step 1:** For each of the 13 details in spec §4, shoot current | proposed in Kolumn (CSS injected, no code), light + dark; for motion details (arrival, shake, delayed reveal, scroll fades, drop ring) show 3 frames.
- [ ] **Step 2:** Send the numbered sheet; ask which to adopt. **STOP.** Record answers in the ledger.

### Task 8: Build the picked details

**Files:** `src/index.css` (globals, keyframes, reduced-motion lists); components named per detail (e.g. `useBoardDnd.js`/`Column.jsx` for the drop ring); Test `src/__tests__/globalDetails.test.js`.

- [ ] **Step 1:** Per picked detail, a test pinning its rule (e.g. `html` has `-webkit-font-smoothing: antialiased`; a `:where(...):focus-visible` fallback exists; every new keyframe is in BOTH reduced-motion selector lists — CLAUDE.md motion rule).
- [ ] **Step 2:** FAIL → implement → PASS. **Step 3:** Before/after to owner; DESIGN.md entry per detail; commit `style(ui): claude.ai global details`.

### Task 9: Catalog page `/sandbox/system`

**Files:** Create `src/pages/sandbox/SystemCatalog.jsx`; Modify `src/App.jsx` (DEV-only route, same pattern as `/sandbox/asset-preview`); Test `src/__tests__/systemCatalog.test.jsx`.

- [ ] **Step 1: Failing test:** renders a section for every type role, radius step, control height, pad/gap step, shadow token, `--dur-*` token, colour token group, and one block per `ui/` component (test reads `components/ui/` file list and asserts a `data-catalog="<Name>"` element for each — a new component without a catalog entry fails).
- [ ] **Step 2:** FAIL → implement (theme toggle at top; each component shows variants + hover/focus/disabled states) → PASS. Commit `feat(dev): design-system catalog page`.

### Task 10: Screenshot tests `npm run visual`

**Files:** Create `scripts/visual.mjs`; `docs/design-sheets/visual-baselines/{light,dark}.png`; Modify `package.json` (scripts `visual`, `visual:update`; devDeps `pngjs`, `pixelmatch`).

- [ ] **Step 1:** Script follows `scripts/og-generate.mjs`'s dev-server pattern; renders `/sandbox/system` full page at 1280 wide, DPR 1, in both themes; diffs against baselines with pixelmatch threshold 0.1; exits 1 and writes `*-diff.png` when more than 0.1% of pixels differ.
- [ ] **Step 2:** `npm run visual:update` writes baselines; `npm run visual` → exit 0. Change one token locally → exit 1 → revert.
- [ ] **Step 3:** Commit `test(ui): screenshot diffs of the catalog`.

### Task 11: DESIGN.md checklist and tokens reference

**Files:** `DESIGN.md`, `CLAUDE.md`.

- [ ] **Step 1:** Top of DESIGN.md: **"Building a new feature"** — 1) compose from `src/components/ui/` (list); 2) style with tokens (role classes, radius scale, `h-control*`, `--pad/--gap`, colour tokens); 3) never: free-form `[…px]` values, raw colours, native textarea/checkbox/select; 4) a missing value → add it to DESIGN.md + `@theme` first, then use it; 5) check `/sandbox/system` and run `npm run visual`.
- [ ] **Step 2:** New **Tokens** section with every role/scale table from this plan; mark §11 "Known debt" items now closed.
- [ ] **Step 3:** CLAUDE.md: Commands gain `npm run visual`; Design System section points to the checklist. Commit `docs(design): new-feature checklist and tokens reference`.
