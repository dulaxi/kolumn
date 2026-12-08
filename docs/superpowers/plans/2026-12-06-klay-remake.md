# Klay Remake Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the app's flat 12×11 Klay with the bible Klay and remake all 23 live animations on it, group by group, each group approved by the owner before it is wired in.

**Architecture:** A small engine (`engine.js`: palette, eye transforms, facings, frame composer) ported from the owner's reference library; poses copied verbatim from it; animations become data — a fixed canvas plus frames of *Klay pose + positioned prop layers + duration + beat*. `PixelKlay`/`KlayStatic` render composed frames as SVG rects. Scenes live in one file per group and register into a single `ANIMATIONS` map.

**Tech Stack:** React 19, Vitest + Testing Library, plain JS sprite data, Node + `playwright-core` (system Chrome, `channel: 'chrome'`) for previews.

**Spec:** `docs/superpowers/specs/2026-12-06-klay-remake-design.md`

## Global Constraints

- Work only in this worktree (`.claude/worktrees/klay-remake`, branch `feat/klay-remake`). Never edit the main checkout.
- Klay art: 12×14 logical, doubled to 24×28 fine; Klay pixels always 2×2 blocks. Props may use true fine pixels.
- Palette — bible keys exactly: `o #8BA32E` `l #C2D64A` `O #617023` `m #A8969E` `M #8F8088` `k #1B1B18` `w #EDEFE2` `r #C2566E` `d #33303B` `b #5B8FD1` `B #2E4F7A`. App prop keys (renamed to avoid collisions): `C #FDFBF7` cream, `h #D4A843` honey, `c #C27A4A` copper, `s #E0DBD5` sand, `S #C4BFB8` mist, `K #5C5C57` charcoal, `u #1A5DBA` blueprint blue, `U #DCEBF9` blueprint line. No other hex values.
- `m`/`M` only in Klay's pose. `k` only as eyes (Klay's pose, or a layer flagged `eyes: true` — mushrooms).
- Eye grammar: blink = `blink(pose)` (eyeless), 120–160 ms; `shock()` only for damage/alarm; never for joy.
- Timing bands: loader `tap` 1000–2000 ms total; medium animations 4000–8000 ms total with hold+blink beats ≥ 70% of the time and 1–2 blink frames; upsell `converse`/`tick-sweep`/`handshake` ≤ 4200 ms with the first `act` beat starting ≤ 500 ms; `scurry` exactly 2 frames × 150 ms; `tier-*` action pass ≤ 2000 ms, then rest with a blink every 4000–6000 ms.
- No arms. Teammates are mushrooms (copper cap, cream stem with mist edge, ink eyes), facing Klay, never mauve, no sprout.
- Default facing three-quarter right; dashboard scenes face left. Facings never flip the sprout or props (bible §5).
- Every animation canvas is fixed for all its frames; Klay is bottom-anchored (`y = h - 28 - lift`).
- Reduced motion freezes on the resting frame; `role="img"` + `aria-label` unchanged.
- Frame durations only — no frame rate, no tweening, ≤ ~6 fps.

## Review Focus

1. **Theme contrast** — cream/sand/mist props and mushroom stems on the cream page and on the dark page: every prop keeps a visible edge. Owned by Task 3 rule `cream props carry an edge`, plus the preview rendering both themes at each group's review gate.
2. **Animation switch mid-loop** — `PixelKlay` receiving a new `animation` with fewer frames while a timer is pending must not crash or show a blank frame (existing regression). Owned by Task 2 test `does not crash when animation switches to a shorter sequence mid-loop`.
3. **Unknown animation name** — a stale DB/config value must render `idle`, not throw. Owned by Task 2 test `unknown names fall back to idle`.
4. **Layout stability** — the tallest frame must not change the element's box between frames (no jump in the dashboard/upsell layouts). Owned by Task 2 test `svg size is constant across every frame of an animation`.
5. **playOnce under reduced motion** — tier badges must show the resting frame immediately, no timers. Owned by Task 2 test `playOnce + reduced motion renders the rest frame with no timers`.

---

## Frame format (used by every task)

```js
// An animation
{ w, h,                 // fixed canvas in fine pixels (w ≥ 24, h ≥ 28)
  playOnce?: { restFrom: number, blinkEveryMs: [min, max] }, // tiers only
  frames: [Frame] }

// A frame
{ klay: { pose: string[] /* 24×28 */, x: number, lift?: number, facing?: 'right'|'left'|'front' } | null,
  layers?: [{ art: string[], x: number, y: number, eyes?: boolean }], // drawn after Klay, in order
  ms: number,
  beat: 'hold' | 'blink' | 'act' }
```

---

### Task 1: Engine, palette, poses

**Files:**
- Create: `docs/klay/reference/sprite-animations.js` (copy of `klay-fm/handoff/files/sprite-animations.js` from the main checkout, byte-identical, sha256 `862e64066e11cee9d4c94fde5ff436c58cb6df9687aaf748cf661bdbbc45679b`)
- Create: `src/components/klay/engine.js`, `src/components/klay/poses.js`
- Test: `src/__tests__/klayEngine.test.js`

**Interfaces:**
- Produces (`engine.js`): `PALETTE` (object, Global Constraints values); `KLAY_W = 24`, `KLAY_H = 28`; `blink(pose)`, `droop(pose)`, `shock(pose)`, `shut(pose)`, `front(pose)`, `mirror(pose)` — each `string[] → string[]`, ported verbatim from reference lines 14–97; `face(pose, facing)`; `composeFrame(anim, frame) → string[]` (h rows × w chars, `.` transparent).
- Produces (`poses.js`): named exports copied verbatim from the reference: `BASE SINK SWAY WALK_L WALK_R LOOK_L LOOK_R SLEEP_EX SLEEP_IN SLEEP_IN_Z SLEEP_EX_Z ALERT_POP ALERT_HOLD CHEER_CROUCH CHEER_HOP CHEER_LAND JUMP_CROUCH JUMP_LAUNCH JUMP_AIR JUMP_FALL JUMP_LAND SPROUT_NUB SPROUT_STEM SPROUT_BUD SPROUT_POP BLOOM_BUD BLOOM_HALF BLOOM_FULL`.

- [ ] **Step 1: Copy the reference file and verify its hash**

Run: `shasum -a 256 docs/klay/reference/sprite-animations.js`
Expected: `862e6406…79b`

- [ ] **Step 2: Write the failing tests** in `klayEngine.test.js`:
  - `palette matches the bible and app values exactly` — `expect(PALETTE).toEqual({...19 keys from Global Constraints})`.
  - `blink removes every k and nothing else` — `blink(BASE)` has no `k`; replacing `m` back at former `k` cells equals `BASE`.
  - `shock widens each eye outward, keeping the gap centred` — on `front(BASE)` the eye row reads `mmkkmmmmkkmm`-style: left eye's run ends where it started on the inner side; the gap width between eyes is unchanged.
  - `shut equals droop(shock(p))`.
  - `front drops the side plane but keeps the plant shading` — no `M` in `front(BASE)`; rows 0–11 identical to `BASE`.
  - `mirror flips Klay rows only` — rows 0–11 (sprout) unchanged; row 14 reversed.
  - `composeFrame bottom-anchors Klay` — anim `{w:40,h:36}`, frame `{klay:{pose:BASE,x:8}}`: row 35 contains BASE row 27 at columns 8–31; rows 0–7 are all `.`.
  - `composeFrame draws layers over Klay and clips at the canvas edge`.
  - `every pose is 28 rows of 24 chars using only o l O m M k` (loop over `poses.js` exports).

- [ ] **Step 3: Run and see them fail**

Run: `npx vitest run src/__tests__/klayEngine.test.js`
Expected: FAIL (modules missing).

- [ ] **Step 4: Implement `engine.js` and `poses.js`** — transforms and poses are copied, not rewritten; `face(p,'left')=mirror(p)`, `face(p,'front')=front(p)`; `composeFrame` fills a `h×w` grid of `.`, blits `face(pose,facing)` at `(x, h-28-(lift??0))`, then each layer at `(x,y)`.

- [ ] **Step 5: Run and see them pass** — same command, expected PASS.

- [ ] **Step 6: Commit** — `feat(klay): port the bible Klay engine, palette and poses`

---

### Task 2: Renderer, registry and placeholders

Switches the app to the new format in one step. Every one of the 23 live names exists from here on as a placeholder, so callers and the greeting test keep working while groups land.

**Files:**
- Create: `src/components/klay/scenes/index.js` (registry), `src/components/klay/scenes/placeholder.js`, `src/components/klay/scenes/upsell.js` (placeholder `UPSELL_CANVAS = { w: 24, h: 28 }`, `UPSELL_REST = { chat: [], agentic: [], tools: [] }` until Task 12)
- Modify: `src/components/klay/KlayJourney.jsx` (`scale` prop → `px`; travel maths unchanged)
- Rewrite: `src/components/klay/PixelKlay.jsx`, `src/components/klay/KlayStatic.jsx`, `src/components/klay/klayAnimations.js` (becomes a re-export shim: `export { ANIMATIONS } from './scenes'`, `export { UPSELL_REST, UPSELL_CANVAS } from './scenes/upsell'`)
- Modify: every caller listed in the spec to pass `px` instead of `scale`; `UpsellStep.jsx` derives its box from `UPSELL_CANVAS`.
- Rewrite tests: `src/__tests__/klayAnimations.test.js`, `KlayStatic.test.jsx`; keep the others green.
- Create test: `src/__tests__/klayRuntime.test.jsx`

**Interfaces:**
- Consumes: Task 1 `composeFrame`, `PALETTE`, `blink`, `BASE`.
- Produces: `<PixelKlay animation px playOnce paused label className />` (`px` = CSS px per fine pixel, integer, default 3). `<KlayStatic layers w h px className />`. `ANIMATIONS: Record<string, Animation>` with `ANIMATIONS.idle` always present. `placeholder(name) → Animation` marks `{ placeholder: true }`. `LIVE_ANIMATIONS` (array of the 23 names, in build order, exported from `scenes/index.js`). Upsell exports `UPSELL_CANVAS = { w, h }` and `UPSELL_REST = { chat, agentic, tools }` (layer arrays) — placeholders until Task 12.

- [ ] **Step 1: Write the failing tests** (`klayRuntime.test.jsx`):
  - `every live name is registered` — each of `LIVE_ANIMATIONS` is a key of `ANIMATIONS`; length 23.
  - `unknown names fall back to idle` — `<PixelKlay animation="nope" />` renders the `idle` first frame's rect count.
  - `svg size is constant across every frame of an animation` — for each animation, `width === w*px`, `height === h*px`, checked after advancing fake timers through every frame.
  - `renders one rect per coloured pixel of the composed frame`.
  - `stays on frame 0 while paused`.
  - `does not crash when animation switches to a shorter sequence mid-loop` (port the existing case).
  - `playOnce plays to restFrom, then blinks on the rest pose` — fake timers: after the action pass the rendered frame equals the rest frame; after `blinkEveryMs[1]` a blink frame (no `k` in Klay's cells) appears for 120–160 ms, then the rest frame returns.
  - `playOnce + reduced motion renders the rest frame with no timers` — mock `useReducedMotion` → true; `vi.getTimerCount() === 0`.
- [ ] **Step 2: Run and see them fail** — `npx vitest run src/__tests__/klayRuntime.test.jsx`, expected FAIL.
- [ ] **Step 3: Implement** the registry (placeholders = `idle`-based, canvas 24×28, one `hold` frame), `PixelKlay` (composes the current frame, maps chars to `PALETTE`, `shapeRendering: crispEdges`, timers as today plus the playOnce rest-blink cycle), `KlayStatic` (renders `layers` on a `w×h` canvas), and update callers: starting `px` — EmptyState 3, NotFound inline 2 / page 3, BoardView 2, RouteLoadingShell 3, Dashboard 2, Billing 2, Upsell 2. Dashboard wrapper changes from `-top-12` to bottom-anchored (`bottom-full mb-2`) so taller frames grow upward.
- [ ] **Step 4: Run the whole suite** — `npm run test`, expected all PASS (rewritten Klay tests included).
- [ ] **Step 5: Lint + build** — `npm run lint && npm run build`, expected 0 errors.
- [ ] **Step 6: Commit** — `feat(klay): render the new Klay format, with placeholders for the 23 live scenes`

---

### Task 3: Preview tool + rule tests

**Files:**
- Create: `scripts/klay-preview.mjs`
- Create test: `src/__tests__/klayRules.test.js`

**Interfaces:**
- Consumes: `ANIMATIONS`, `LIVE_ANIMATIONS`, `composeFrame`, `PALETTE`.
- Produces: `node scripts/klay-preview.mjs <name...> --out <dir> [--px N]` writes, per name: `<name>.svg` (animated, SMIL `<animate>` on frame visibility using each frame's `ms`), and one `<group>-sheet.png` (all frames in order, light page `#FAF8F6` and dark page `#1B1B18` side by side) rendered with `playwright-core` `chromium.launch({ channel: 'chrome' })`. Output dir defaults to the OS temp dir; never inside the repo.
- Produces (rules, applied to every non-placeholder animation):
  - `layers never use mauve` (`m`, `M` absent from all layer art).
  - `k only as eyes` (`k` absent from layers unless `eyes: true`).
  - `blink frames are the eyeless pose for 120–160 ms` (`beat:'blink'` ⇒ no `k` in `klay.pose`, `ms` in range).
  - `timing bands` — per Global Constraints, by name group (loader / upsell / scurry / tier / medium).
  - `every frame fits its canvas` (Klay + layers within `w×h`).
  - `dashboard scenes face left` (every frame of the 12 dashboard names has `klay.facing === 'left'`).
  - `cream props carry an edge` (any layer containing `C` also contains `S` or `K`, so it exists on the cream page).

- [ ] **Step 1: Write `klayRules.test.js`** with the seven cases above (placeholders skipped via `anim.placeholder`).
- [ ] **Step 2: Run** — `npx vitest run src/__tests__/klayRules.test.js`, expected PASS (only placeholders exist).
- [ ] **Step 3: Write `scripts/klay-preview.mjs`** and run it on `idle`: `node scripts/klay-preview.mjs idle --out "$TMPDIR/klay-preview"`; expected: `idle.svg` and `idle-sheet.png` exist; open the PNG and check both themes render.
- [ ] **Step 4: Commit** — `test(klay): rule tests and a preview tool for review rounds`

---

### Tasks 4–12: one group per task (same template)

Each group task follows these steps. Per-group specifics are in the table after the template.

**Files:** create `src/components/klay/scenes/<group>.js` (animations + that group's prop art); register its names in `scenes/index.js` (replacing the placeholders); modify the placement listed.

- [ ] **Step 1: Write the failing group test** in `src/__tests__/klayScenes.<group>.test.js`: each name is registered and **not** a placeholder, plus the group's content assertions from the table.
- [ ] **Step 2: Run it and see it fail.**
- [ ] **Step 3: Author the animations** in `scenes/<group>.js` with poses from `poses.js`, transforms from `engine.js`, props as layers. Stage hand actions as body contact (no arms).
- [ ] **Step 4: Run** `npx vitest run src/__tests__/klayScenes.<group>.test.js src/__tests__/klayRules.test.js` — expected PASS.
- [ ] **Step 5: Preview** — `node scripts/klay-preview.mjs <names> --out "$TMPDIR/klay-<group>" --px <slot px>`; send the sheet PNG and the animated SVGs to the owner.
- [ ] **Step 6: OWNER GATE — stop.** Do not start the next group until the owner approves this one. Apply their changes, re-preview, repeat.
- [ ] **Step 7: Wire + verify in the app** — run the dev server, open the placement in light and dark, check size, spacing and clipping; adjust that placement's `px`/offset only.
- [ ] **Step 8: Run** `npm run test` — expected all PASS.
- [ ] **Step 9: Commit** — `feat(klay): <group> scenes on the bible Klay`

| Task | Group | Names | Placement to verify | Content assertions |
|---|---|---|---|---|
| 4 | `loader` | `tap` | `BoardView`, `RouteLoadingShell` | total 1000–2000 ms; ≥ 3 frames |
| 5 | `lost` | `look` | `NotFoundState` inline + `/404` page | uses `LOOK_L` and `LOOK_R`; 1–2 blinks |
| 6 | `empty` | `converse`, `blueprint`, `duo` | Chat list, Builder, Workspace empty states | `converse` has a bubble layer and a reply layer; `blueprint` ends with three column shapes in `u`/`U`; `duo` has a mushroom layer (`eyes:true`, keys `c C S k` only) that enters from the right and faces Klay |
| 7 | `dashMorning` | `sweep`, `ship`, `sprout-columns` | Dashboard (force slot via `getGreetingSlot` mock or system clock) | all frames `facing:'left'`; props on Klay's left |
| 8 | `dashAfternoon` | `push-card`, `flow`, `progress` | Dashboard | same; `push-card`'s act frames have Klay `x` shifted toward the card (lean) |
| 9 | `dashEvening` | `checklist`, `box-lid`, `last-move` | Dashboard | same |
| 10 | `dashNight` | `lamplight`, `night-focus`, `moonsleep` | Dashboard | same; `moonsleep` uses `SLEEP_*` poses and its held state uses `shut()` eyes |
| 11 | `billing` | `tier-free`, `tier-pro`, `tier-team` | Settings › Billing (all three tiers via profile tier) | each has `playOnce`; `tier-free` uses the `SPROUT_*` sequence; `tier-team` has two mushroom layers (big ≈ 18×16 fine, small ≈ 14×12) flanking Klay, both facing him |
| 12 | `upsell` | `tick-sweep`, `handshake`, `scurry` (+ re-check `converse`) | Onboarding upsell step | `scurry` = `WALK_L`/`WALK_R` 2 × 150 ms; `UPSELL_CANVAS` covers every upsell scene; `UPSELL_REST.{chat,agentic,tools}` match the first frame's prop layers of `converse`/`tick-sweep`/`handshake` (port the existing "resting props sit exactly where their scenes draw them" test) |

---

### Task 13: Remove the old Klay, update docs, regenerate share images

**Files:**
- Modify: `src/components/klay/scenes/index.js` (delete `placeholder` support), `src/components/klay/klayAnimations.js` (keep only the re-exports still imported; delete if none), `.claude/skills/klay/SKILL.md` (describe the new engine, format, no-arm and mushroom rules; drop the old grid/palette sections), `docs/klay-bible.md` (replace the "Divergence from this repo" appendix with a one-paragraph note that the app now implements the bible, dated)
- Regenerate: `public/og/*.png` via `npm run og`
- Test: `src/__tests__/klayRuntime.test.jsx`

- [ ] **Step 1: Write the failing test** `no placeholders remain and only live names plus idle are registered` — `Object.keys(ANIMATIONS).sort()` equals `[...LIVE_ANIMATIONS, 'idle'].sort()` and none has `placeholder`.
- [ ] **Step 2: Run it** — expected PASS only if Tasks 4–12 are done; otherwise FAIL naming the leftover.
- [ ] **Step 3: Delete** placeholder code, the old sprite data, `COARSE_*` exports, and the dev-only sandboxes' Klay specimens if they still reference removed names (`grep -rn "COARSE_\|UPSELL_REST_PROPS\|scale={" src` returns nothing Klay-related).
- [ ] **Step 4: Update the skill and bible appendix.**
- [ ] **Step 5: Regenerate share images** — `npm run og`; spot-check three PNGs show the new Klay.
- [ ] **Step 6: Full verification** — `npm run lint && npm run test && npm run build`, expected 0 errors / all PASS / build OK; then walk every placement in the browser in light and dark.
- [ ] **Step 7: Commit** — `refactor(klay): retire the old sprite; docs and share images follow the bible`
