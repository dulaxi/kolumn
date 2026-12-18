# Profile pictures Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every user gets a private, hand-drawn profile picture (one of 33 generative styles × 7 colours × a seed), re-rollable in Settings, shown in place of their own initials everywhere they appear to themselves.

**Architecture:** A pure SVG renderer in `src/components/ui/profilePicture/` draws `{ style, seed, colour }`, ported verbatim from the approved sandbox. Pure roll rules live in `src/lib/profilePicture.js`; an owner-only `profile_pictures` table stores the three values; a small Zustand store loads/creates/saves it. A `PersonAvatar` component swaps the picture in for the viewer's own initials; teammates keep `ui/Avatar`.

**Tech Stack:** React 19, Tailwind v4 tokens, Zustand, Supabase (Postgres + RLS), Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-17-profile-pictures-design.md` (read it first; the sandbox `src/pages/sandbox/AvatarSymbolsSandbox.jsx` is the drawing reference).

## Global Constraints

- Work in the worktree `.claude/worktrees/avatar-symbols` on `feat/avatar-symbols`. Never commit `klay-fm/` or `docs/design-sheets/`. Never merge or push without the owner. Commits are conventional (`feat(profile):`, `test(profile):`, `docs:`) and end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Drawings are frozen.** Port each drawing function byte-for-byte in behaviour from the sandbox; the only intended change is Monogram's letter (Task 2). Never "tidy" a drawing: changing one redraws every user who has that style.
- Tokens only, no hex in app code (`designSystemScan` / `uiDarkTheme` tests). Phosphor icons only, 20px in buttons.
- `src/components/ui/**` imports no store and no `lib/env` (`uiImportGraph.test.js`). `CardVisual` is prerendered on marketing pages, so it must not import a store (`prerenderEnv.test.js`): it takes the picture as a prop.
- Toasts only through `showToast`. Shuffle shows **no** success toast; a failed save shows `showToast.error("Couldn't save your picture")`.
- Copy (exact): row title `Picture`; description `Only you see this.`; button `Shuffle`; strip label `Earlier`.
- The 33 style ids, in this order: `1d 2c 2d 3a 4a 5b 5c 5d 7b 7c 8a 9 11 12 15 16 19 20 23 24 25 28 29 30 32 34 36 38 43 48 49 52 54`. The 7 colours, in this order: `Lime Mauve Copper Honey Mint Blue Sand` (spec table for circle/tone tokens).
- The picture never leaves the viewer: never put it in presence, `last_move`, or any table but `profile_pictures`.
- Applying the migration to the live Supabase project is outward-facing: ask the owner first (Task 4).
- Don't touch AI files (CLAUDE.md "Parked").

## Review Focus

1. **Sign out, sign in as someone else in the same tab** → the first user's picture must never show for the second (store resets on `session:reset`). Test in Task 5.
2. **Two tabs open on first load** → exactly one row, and both tabs end on the same picture (upsert-ignore, then re-read). Test in Task 5.
3. **Shuffle clicked fast, or a save fails mid-run** → the server ends on the last roll; a failed final save shows what is actually saved, not an older roll. Test in Task 5.
4. **Display name empty, a digit, an emoji or accented ("Élan")** → Monogram roll never crashes; "Élan" gives E, the others any letter. Test in Task 3.
5. **A stored row the client can't draw** (unknown style/colour) → initials, not a crash or an empty circle. Test in Task 1 (`ProfilePicture` returns null) and Task 7 (`PersonAvatar` falls back).

---

### Task 1: Picture renderer and the first 11 styles

**Files:**
- Create: `src/components/ui/profilePicture/random.js`, `colours.js`, `ink.jsx`, `drawings/*.jsx` (one file per sandbox drawing function used, plus its data constants), `styles.js`
- Create: `src/components/ui/ProfilePicture.jsx`
- Modify: `src/pages/sandbox/AvatarSymbolsSandbox.jsx` (temporary export only), `src/__tests__/uiDarkTheme.jsx` consumers per its pattern
- Test: `src/__tests__/profilePicturePort.test.jsx` (temporary; deleted in Task 8), `src/__tests__/ProfilePicture.test.jsx`

**Interfaces:**
- Produces:
  - `random.js`: `rng(seed)`, `pick(r, list)`, `between(r, lo, hi)`, `toPath(pts, close)`, `safeId(id)` — copied from the sandbox.
  - `colours.js`: `PICTURE_COLOURS: { name, bg, tone }[]` (7, spec order and tokens), `colourByName(name) → colour | undefined`, `isSand(c)`, `toneFill(c)`, `toneOpacity(c)`.
  - `ink.jsx`: `InkDefs()` (the six filters, ids unchanged), `STROKE`, `Tint`, `Crop`, `blobPath`, `blobAt`.
  - `styles.js`: `PICTURE_STYLES: { id, title, draw, inset }[]` in the constraint order, `STYLE_IDS: string[]`, `styleById(id)`. `draw` is a component taking `{ n, colour }`. Task 1 fills ids `1d … 8a`; Task 2 adds the rest.
  - `ProfilePicture({ picture, size = 24, ringed = false, ringColor = 'ring-[var(--surface-card)]', className })` → a `rounded-full overflow-hidden` span, `width/height = size` px, wash look (`background: c.bg; color: var(--text-primary); --av-bg: c.bg`), the 24×24 SVG at 80% when `inset` else full, `aria-hidden`. Returns `null` when `picture` is missing or its style/colour is unknown.

- [ ] **Step 1: Expose the reference.** Add to the sandbox: `// eslint-disable-next-line react-refresh/only-export-components` then `export const __shortlist = () => shortlistRows({ twoTone: true })`.
- [ ] **Step 2: Write the failing parity test** `profilePicturePort.test.jsx`: for every row of `__shortlist()` whose id is in `STYLE_IDS` and isn't `'15'`, for seeds 0–19 and each of the 7 colours, `renderToStaticMarkup(<svg><Ref n={seed} colour={c} /></svg>)` with the sandbox row's `spec.draw` and the sandbox colour of the same name equals the same render of `styleById(id).draw` with `colourByName(name)`; and `!!row.spec.inset === styleById(id).inset`.
- [ ] **Step 3: Run** `npx vitest run src/__tests__/profilePicturePort.test.jsx` — FAIL (modules missing).
- [ ] **Step 4: Port** the helpers and the drawings for `1d 2c 2d 3a 4a 5b 5c 5d 7b 7c 8a` (the sandbox `VARIATIONS` entries and `TWO_TONE` draws they resolve to; 2c/3a/7b become wash + inset as `shortlistRows` does). Keep every `useId`/`safeId` pattern.
- [ ] **Step 5: Run** the parity test — PASS.
- [ ] **Step 6: Write `ProfilePicture.test.jsx`:** each registered style × colour renders at 16 and 40 without throwing; size sets width/height; `picture={{ style: 'nope', seed: 1, colour: 'Lime' }}` and `{ …, colour: 'Teal' }` render nothing; under `data-theme="dark"` `hardcodedColours(root)` is empty.
- [ ] **Step 7: Run** `npx vitest run src/__tests__/ProfilePicture.test.jsx src/__tests__/uiImportGraph.test.js` — PASS.
- [ ] **Step 8: Commit** `feat(profile): picture renderer and the first 11 styles`.

### Task 2: The other 22 styles, frozen

**Files:**
- Create: `src/components/ui/profilePicture/drawings/*.jsx` (remaining)
- Modify: `src/components/ui/profilePicture/styles.js`
- Test: `src/__tests__/profilePictureFrozen.test.jsx` (+ its committed `__snapshots__`), extend `profilePicturePort.test.jsx`

**Interfaces:**
- Consumes: Task 1's helpers and registry.
- Produces: `PICTURE_STYLES` complete (33, constraint order); `STYLE_IDS.length === 33`.

- [ ] **Step 1: Write failing tests.** Parity now covers all 33 except 15. In `profilePictureFrozen.test.jsx`:
  - `STYLE_IDS` equals the constraint list exactly.
  - Per style: `renderToStaticMarkup` of seed 7, colour Honey `toMatchSnapshot()` — the freeze.
  - Two colours: for every style except `23` and `49`, every non-Sand colour, seeds 0–19, the markup contains `colour.tone`.
  - Monogram: `styleById('15')` at seed 18 draws the letter `S` and seed 0 draws `A` (`seed % 26` → A–Z).
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Port** ideas `9 … 54` (the `KEPT_IDEAS` entries; 9/11/19/32 via their `TWO_TONE` draws). Monogram: identical to the sandbox except `letter = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[n % 26]`.
- [ ] **Step 4: Run** `npx vitest run src/__tests__/profilePicture*` — PASS, snapshots written. If the two-colour test fails for some style and seeds, **do not change the drawing**: stop and report the style and seeds.
- [ ] **Step 5: Commit** `feat(profile): the other 22 styles, snapshot-frozen` (include the snapshot file).

### Task 3: Roll rules

**Files:**
- Create: `src/lib/profilePicture.js`
- Test: `src/__tests__/profilePictureRoll.test.js`

**Interfaces:**
- Consumes: `STYLE_IDS`, `PICTURE_COLOURS` (Task 1–2); `PROFILE_COLORS` (`src/constants/colors.js`).
- Produces:
  - `SEED_LIMIT = 100000`
  - `initialOf(name: string) → 'A'…'Z' | null` — NFD, strip combining marks, first character uppercased if A–Z.
  - `rollPicture({ current?: Picture, displayName?: string, random = Math.random }) → { style, seed, colour }` — style uniform over `STYLE_IDS` minus `current?.style`; colour uniform over the 7 names; seed uniform in `[0, SEED_LIMIT)`; when style is `'15'` and `initialOf(displayName)` is a letter, seed becomes `seed - (seed % 26) + letterIndex`, minus 26 if that reaches `SEED_LIMIT`.
  - `isPicture(v) → boolean` — known style, known colour, integer seed in range.
  - `DEFAULT_PROFILE_COLOR = 'bg-[#7EB8DA]'`; `needsTeammateColour(color) → boolean` — true for null, `''` or the default.
  - `randomTeammateColour(random = Math.random) → string` — a `PROFILE_COLORS[i].value`.

- [ ] **Step 1: Write failing tests:** 2,000 rolls from a seeded `random` with `current: { style: '9', … }` never return `'9'` and hit all 32 others; every roll passes `isPicture`; with a `random` forcing style `'15'`, `displayName: 'Sam'` → `seed % 26 === 18`, `'Élan'` → 4, `''`/`'123'`/`'🙂'` → any valid seed, no throw; `needsTeammateColour` true for `null`, `''`, `'bg-[#7EB8DA]'`, false for `PROFILE_COLORS[0].value`; `randomTeammateColour` always returns a `PROFILE_COLORS` value.
- [ ] **Step 2: Run** `npx vitest run src/__tests__/profilePictureRoll.test.js` — FAIL.
- [ ] **Step 3: Implement** the functions above.
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(profile): roll rules`.

### Task 4: The private table

**Files:**
- Create: `supabase/migrations/2026-12-17-profile-pictures.sql`
- Modify: `supabase/schema.sql` (same table, after `profiles`)
- Test: `src/__tests__/profilePicturesMigration.test.js` (static, like `projectsMigration.test.js`)

**Interfaces:**
- Produces: `public.profile_pictures(user_id uuid primary key references auth.users(id) on delete cascade, style text not null check (style in (…33 ids…)), seed integer not null check (seed >= 0 and seed < 100000), colour text not null check (colour in (…7 names…)), updated_at timestamptz not null default now())`; RLS on; one policy `profile_pictures_owner` `for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))`.

- [ ] **Step 1: Write failing tests:** the migration and `schema.sql` both contain the table; the style check lists exactly `STYLE_IDS` (import it) and the colour check exactly the 7 names; RLS enabled; the only policy is the owner rule; the text has no `using (true)`; `on delete cascade` present.
- [ ] **Step 2: Run** — FAIL. **Step 3:** write the SQL. **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(profile): private profile_pictures table`.
- [ ] **Step 6: Ask the owner** before applying the migration to the Supabase project (needed for Tasks 6–8's in-app checks). Apply only on a yes; then, with two throwaway users (`verify` skill), confirm user B's select of A's row returns nothing and B's update/insert for A's `user_id` is refused.

### Task 5: Picture store

**Files:**
- Create: `src/store/profilePictureStore.js`
- Test: `src/__tests__/profilePictureStore.test.js` (mock `../lib/supabase` like `authStoreProjectInstructions.test.js`)

**Interfaces:**
- Consumes: Task 3 (`rollPicture`, `isPicture`, `needsTeammateColour`, `randomTeammateColour`); `useAuthStore` (`user`, `profile`, `updateProfile`); `onStoreEvent('session:reset')`.
- Produces: `useProfilePictureStore` with `{ picture: Picture | null, saved: Picture | null, loaded: boolean, ensurePicture(): Promise<void>, setPicture(p): Promise<{ ok }>, resetStore() }`.
  - `ensurePicture` — once per user id (an in-flight promise keyed by id): select `style, seed, colour` for the user (`maybeSingle`); if none, `rollPicture({ displayName: profile.display_name })` and `upsert(…, { onConflict: 'user_id', ignoreDuplicates: true })`, then select again and use **that** row. Then, if `needsTeammateColour(profile.color)`, `updateProfile({ color: randomTeammateColour() })`. Errors: `logError`, no toast, `picture` stays null.
  - `setPicture` — shows `p` at once; saves are serialised: one in flight, newer picks replace a single pending value, sent when the flight lands. A success sets `saved`. When the last save fails: `picture = saved` and the error toast.
  - `resetStore` on `session:reset`.

- [ ] **Step 1: Write failing tests:** existing row → `picture` set, no upsert; no row → one upsert with `ignoreDuplicates: true` and `picture` equals the **re-read** row even when it differs from the rolled one (two tabs); default `profiles.color` → `updateProfile` called once with a `PROFILE_COLORS` value; a picked colour → not called; three quick `setPicture` calls → at most two network writes and the last write carries the third picture; final save fails → `picture` equals the last saved one and `showToast.error("Couldn't save your picture")`; `emitStoreEvent('session:reset')` → `picture` null and a later `ensurePicture` for a new user reloads.
- [ ] **Step 2: Run** — FAIL. **Step 3:** implement. **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat(profile): picture store`.

### Task 6: Settings — Picture row and earlier rolls

**Files:**
- Create: `src/components/settings/PictureRow.jsx`
- Modify: `src/components/settings/ProfileSection.jsx` (remove Avatar + Color rows, their imports and the `IconPicker` state; add `<PictureRow />` first), `src/components/layout/AppLayout.jsx` (mount `<InkDefs />` once; call `ensurePicture()` when `profile?.id` is set)
- Test: `src/__tests__/PictureRow.test.jsx`, update `settingsSections.test.jsx` if it asserts the old rows

**Interfaces:**
- Consumes: `ProfilePicture`, `InkDefs` (Task 1), `rollPicture` (Task 3), `useProfilePictureStore` (Task 5), `SettingsRow`, `Button`, `Shuffle`.
- Produces: `PictureRow()` — renders `SettingsRow title="Picture" description="Only you see this."` with the 40px picture and `Button variant="secondary" size="sm"` (`<Shuffle />` + `Shuffle`), followed by the strip (copy the sandbox `PickerF` strip: right-aligned, `gap-2 pb-3`, `Earlier` label styled like the sandbox `Hint`, 24px pictures, opacity `1 - i * 0.1`). Strip state is local (`useState`), max 8, newest first. Shuffle: current → front of strip, `setPicture(rollPicture({ current, displayName }))`. Clicking an earlier one: it becomes current (removed from the strip), the replaced current goes to the front. Each strip item is a `<button aria-label="Use this earlier picture">`. Strip hidden while empty. While `picture` is null the row shows a `Skeleton variant="circle"` at 40px and Shuffle is disabled.

- [ ] **Step 1: Write failing tests:** row title/description/button text exact; Shuffle calls `setPicture` with a picture whose style differs from the current; after 10 shuffles the strip shows 8, newest first; clicking strip item 3 calls `setPicture` with it and puts the old current first; no toast on Shuffle success; no Avatar/Color rows remain.
- [ ] **Step 2: Run** — FAIL. **Step 3:** implement. **Step 4: Run** `npm run test` — PASS.
- [ ] **Step 5: Check in the app** (`verify` skill; needs Task 4 applied): Settings → General in light and dark; Shuffle ten times; reload — the picture persists and the strip is empty.
- [ ] **Step 6: Commit** `feat(settings): picture row with earlier rolls`.

### Task 7: You see yourself; teammates see initials

**Files:**
- Create: `src/utils/isSelf.js`, `src/components/PersonAvatar.jsx`
- Modify: `CardVisual.jsx` (new `picture` prop, default null), `Card.jsx` (pass it from the store), every other `CardVisual` caller inside the app (pass it; marketing callers don't), `cardDetail/AssigneePicker.jsx`, `layout/UserMenu.jsx` (both spots), `filters/AssigneeFilter.jsx`, `composer/MentionPanel.jsx`, `projects/MemberAvatars.jsx`, `composer/ComposerChips.jsx` if it draws a person, `BoardShareModal.jsx` and `workspace/WorkspaceMembers.jsx` (self row → picture; others → today's initials circle, icon branch and `DynamicIcon` import removed), `pages/BoardsPage.jsx` and `store/boardStore/slices/cardsSlice.js` (stop sending `icon`), `store/workspacesStore.js` (stop mapping `icon`)
- Test: `src/__tests__/PersonAvatar.test.jsx`, `src/__tests__/noProfileIcon.test.js`, update existing CardVisual / AssigneePicker / UserMenu tests that assert the icon

**Interfaces:**
- Consumes: `ProfilePicture` (Task 1), `useProfilePictureStore` (Task 5).
- Produces: `isSelf({ id, name }, profile) → boolean` (id match when `id`, else trimmed case-insensitive name match against `profile.display_name`; replaces `isMeName`/`isMeEntry`/`isMeRef`); `PersonAvatar({ name, id = null, size = 'sm', ringed, ringColor, className })` — `ProfilePicture` at the `Avatar` size in px (xs 16, sm 20, md 24, lg 32) when `isSelf` and the picture is drawable, else `<Avatar>` with the same props.

- [ ] **Step 1: Write failing tests:** `PersonAvatar` for me → picture, for a teammate with my initial → initials, for me with an undrawable picture → initials; `CardVisual` with `picture` and a self assignee renders a picture, without `picture` renders initials (marketing case); the presence payload from `BoardsPage` and the `last_move` built in `cardsSlice` have no `icon` key; `noProfileIcon.test.js` — no file under `src/` outside `__tests__` matches `/\bprofiles?\??\.icon\b/`, and `BoardShareModal.jsx` / `WorkspaceMembers.jsx` / `UserMenu.jsx` / `CardVisual.jsx` / `AssigneePicker.jsx` don't import `DynamicIcon`.
- [ ] **Step 2: Run** — FAIL. **Step 3:** implement. **Step 4: Run** `npm run test && npm run lint && npm run build` — PASS.
- [ ] **Step 5: Check in the app** in light and dark: a card assigned to you, the assignee picker, the sidebar and header user menu, the share dialog, workspace members; a second test user on the same board sees your initials, not your picture; a board with ~50 cards assigned to you scrolls without jank (memoise `ProfilePicture` if it doesn't).
- [ ] **Step 6: Commit** `feat(profile): show your picture to you, initials to teammates`.

### Task 8: Records and cleanup

**Files:**
- Modify: `DESIGN.md` §1 "Avatars", `CLAUDE.md` primitives table (one `ProfilePicture` row: `picture`, `size` px, `ringed`, `ringColor`; private, self only), `src/content/articles/support/anatomy-of-a-card.md` (the "own profile icon" sentence → your picture, only you see it)
- Delete: `src/pages/sandbox/AvatarSymbolsSandbox.jsx`, its route in `src/App.jsx`, `src/__tests__/profilePicturePort.test.jsx`
- Main checkout `.claude/launch.json`: remove only the `avatar-symbols` entry (leave the other changes there; don't commit that file)

- [ ] **Step 1:** Write DESIGN.md §1 Avatars: the profile picture (33 styles, circle + 80% inset rule, two-colour rule with 23/49 excepted, the colour table, felt/pencil/paper ink, frozen drawings), private to self with teammates on `ui/Avatar`, the Settings row + Earlier strip, and the random-once teammate colour.
- [ ] **Step 2:** Update CLAUDE.md and the support article; delete the sandbox, route and parity test; edit launch.json.
- [ ] **Step 3: Run** `npm run test && npm run lint && npm run build && npm run visual` — PASS (no `/sandbox/system` diff expected).
- [ ] **Step 4:** Run the `design-review` skill on the branch; fix what it finds or bring owner calls back.
- [ ] **Step 5: Commit** `docs: record profile pictures; remove the sandbox`. Then hand back to the owner — no merge or push.
