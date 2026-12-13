---
name: klay
description: Use when creating, editing, or animating Klay — Kolumn's pixel mascot — including new animations, expressions, poses, props, or wiring Klay into app UI. Covers the engine, frame format, scene files, rule tests, preview tool and authoring workflow. Character source of truth is docs/klay-bible.md.
---

# Klay — Kolumn's pixel mascot

> **Character source of truth is `docs/klay-bible.md`.** Read it before any
> character work: resolution, palette, eye grammar, facings, timing. The
> code in `src/components/klay/` implements it (since 2026-12-08); the
> owner-approved departures are listed in the bible's closing "This repo"
> note and in the rules below. Where this file and the bible disagree on
> character, the bible wins; on the code, this file wins.

Klay is a squat mossy rock with a sprout on his head, two ink eyes and two
stubby feet, drawn in three-quarter view facing right. Named Klay (Kolumn +
clay). He is the product metaphor made visible: something small, growing
into shape.

**The shipped art is owner-approved, frame by frame.** `klayFrozen.test.js`
fingerprints every composed frame and duration of every animation. A refactor
must leave it green; changing art needs the owner's sign-off first, then
update that one animation's hash.

## Rules

1. **No arms.** Every "hand" action is a lean, a bump, a dip or body contact;
   a held prop rests against his silhouette edge (implied grip, bible §9–10).
2. **Mauve (`m`, `M`) is Klay's alone.** Prop layers never use it.
3. **`k` is eyes only.** Klay's eyes, plus the mushroom teammate's eyes —
   a layer that draws `k` must carry `eyes: true`. Gear has its own chars
   (`d`, `b`, `B`) so `blink()` can't erase it.
4. **The eye grammar** (bible §4): poses are authored with normal eyes;
   `blink()` (eyeless, 120–160 ms, blinks only), `droop()` (tired,
   straining), `shut()` (held sleep), `shock()` (damage and alarm only —
   never excitement; big happy reactions get honey marks beside the head).
5. **Ruling 9 — eyes never touch the silhouette edge.** On a dark page an
   edge eye vanishes and the head reads as notched. `insetEyes()` moves an
   edge eye one logical pixel in; `LOOK_R_IN` is the bible `LOOK_R` with it
   applied. Use it on any derived pose that puts an eye on the edge.
6. **Teammates are mushrooms** (`scenes/mushroom.js`): copper cap, cream
   spots, mist-edged cream stem, ink eyes, stubby feet, on the same 2×2
   grid. They blink in their own colours (a frame with the eyes drawn
   shut), never through `blink()`, and never at a badge's rest.
7. **Honey (`h`) is the mark colour**: the "?" in `look`, the sleep Z,
   Pro's sparkles. White FX `w` disappears on the cream page; the cheer
   hearts are stripped where honey marks replace them.
8. **Chunky Klay, fine props.** Klay is the bible's 12×14 art doubled to
   24×28 — never draw him at fine resolution. Props are drawn at true fine
   resolution as positioned layers; cream props need a mist `S` or charcoal
   `K` edge to read on the cream page.
9. **Low frame rate is the charm.** Durations, not a frame rate: blinks
   120–160 ms, acts ~110–250 ms, holds long. Reactions are short; the
   length goes into the stillness around them. Long loops get a fake-out.
   Scatter one or two blinks through still stretches.
10. **Poses stay verbatim.** `poses.js` is the bible art; new poses are
    derived in scene code (`dip`, `insetEyes`, row splices), not edited in.

## Code map

```
src/components/klay/
├── engine.js        PALETTE, KLAY_W/KLAY_H (24×28), blink droop shock shut,
│                    front mirror face(pose, facing), composeFrame(anim, frame)
├── poses.js         the bible poses, verbatim: BASE SINK SWAY WALK_L/R
│                    LOOK_L/R SLEEP_* ALERT_* CHEER_* JUMP_* SPROUT_* BLOOM_*
├── scenes/
│   ├── index.js     LIVE_ANIMATIONS (the 26 names) + ANIMATIONS registry
│   ├── idle.js      the fallback for unknown names
│   ├── helpers.js   dip, insetEyes, LOOK_R_IN, cols/leftCols/rightCols
│   ├── mushroom.js  dbl, mushroom(cap, stem)
│   ├── loader.js    tap
│   ├── lost.js      look
│   ├── empty.js     converse, blueprint, duo, folder, pick, sent
│   ├── dashMorning.js / dashAfternoon.js / dashEvening.js / dashNight.js
│   │                the dashboard slots (shared 56×28 canvas, grid/line/F)
│   ├── billing.js   tier-free, tier-pro, tier-team
│   └── upsell.js    scurry, tick-sweep, handshake, UPSELL_CANVAS/UPSELL_REST
├── PixelKlay.jsx    plays an animation as SVG rects
├── KlayStatic.jsx   still prop layers on a canvas (upsell station rest props)
├── KlayJourney.jsx  the travelling upsell sprite
├── wholePixel.js    useWholePixel: keeps sprites on whole CSS px
└── useKlayJourney.js the upsell journey clock (DWELL_MS, TRAVEL_MS)
```

### Frame format

```js
const anim = {
  w, h,                     // fixed canvas in fine px, ≥ 24×28; never changes per frame
  playOnce: { restFrom, blinkEveryMs: [4000, 6000] }, // optional: one-shot badges
  frames: [{
    klay: { pose, x, lift, facing },  // pose = 28 rows × 24 chars; feet on the
                                      // canvas's bottom row (lift raises him);
                                      // facing: undefined (right) | 'left' | 'front'
    layers: [{ art, x, y, eyes }],    // fine-res props drawn over Klay, '.' clear
    ms,                               // this frame's duration
    beat: 'hold' | 'blink' | 'act',   // timing class the rule tests check
  }],
}
```

`composeFrame(anim, frame)` returns the frame as `h` strings of `w` palette
chars. Scenes share small builders: `F(pose, ms, beat, layers)` per file,
`grid(w, h, paint)` and Bresenham `line()` (dashMorning) for procedural props
(bible §9 — keep a rigid prop's tip on a fixed radius).

### Runtime

- `<PixelKlay animation="tap" px={2} label="Klay loading cards" />` —
  `animation` is an `ANIMATIONS` key (unknown → `idle`); `px` is CSS px per
  fine pixel (integer), so the svg is a constant `w*px × h*px`; `playOnce`
  plays to `playOnce.restFrom` and rests there, blinking Klay every 4–6 s
  (layers never blink); `paused` freezes; `label` is the accessible name;
  `snap` (default on) nudges the svg onto whole CSS px. Reduced motion
  stops the loop on the rest frame (`playOnce`) or frame 0.
- `KlayStatic` draws prop layers alone; `KlayJourney` walks Klay between
  station boxes (`scurry` in `steps(8, jump-start)`) and plays each
  station's scene once, holding its last frame.
- Whole pixels: `wholePixel.js` (`useWholePixel`) nudges PixelKlay and
  KlayStatic onto whole CSS px, always from the un-nudged layout position.
  KlayJourney parks on the station's rounded page position instead, so the
  sprite and the station's resting props land on the same whole pixel.

### Placements

| Where | Animation | px |
|---|---|---|
| BoardView (cards loading) | `tap` | 2 |
| RouteLoadingShell (slow route) | `tap` | 3 |
| NotFoundState inline / `/404` page | `look` | 2 / 3 |
| ChatListPage / BuilderPage / WorkspacePage / ProjectsPage empty states | `converse` / `blueprint` / `duo` / `folder` | 3 |
| BoardsPage, no board picked | `pick` (faces left, toward the sidebar) | 3 |
| ForgotPasswordPage, link sent (pre-sign-in, always light) | `sent` | 2 |
| Dashboard greeting (one per slot per day, `utils/greeting.js`) | the 12 `dash*` scenes | 2 (≤ 56 px tall) |
| Settings › Billing badge | `tier-free/pro/team`, `playOnce` | 2 |
| Onboarding upsell tour | `converse`, `tick-sweep`, `handshake`, `scurry` | 2 |

## Tests

- `klayRules.test.js` — every live animation against the bible: no mauve in
  layers, `k` only as eyes, blink frames (eyeless Klay or a teammate's own
  blink, 120–160 ms), eyes never on the silhouette edge, everything fits its
  canvas, dashboard scenes face left, cream props carry an edge, and timing
  bands (loader 1–2 s; medium 4–8 s with ≥ 70% hold+blink and 1–2 blinks;
  upsell ≤ 4.2 s acting by 500 ms; tier action pass ≤ 2 s; scurry 2×150 ms).
  Each rule also has a bad fixture it must reject. A new animation needs a
  band in `BANDS`.
- `klayFrozen.test.js` — the art freeze (see above).
- `klayScenes.<group>.test.js` — per-scene intent (what each story must show).
- `klayRuntime.test.jsx`, `klayRegistry.test.js`, `klayEngine.test.js`,
  `KlayStatic.test.jsx`, `KlayJourney.test.jsx`, `useKlayJourney.test.js`.

## Preview tool

```bash
node scripts/klay-preview.mjs <name...> --out <dir> [--px N] [--group label]
```

Writes `<name>.svg` (animated, each frame its own ms) per name and one
`<group>-sheet.png` contact sheet: every frame with its ms and beat, on the
app's light and dark page colours (read from `src/index.css`), wrapping long
rows. `--out` must be outside the repo (use the scratchpad). Needs system
Chrome (playwright-core, `channel: 'chrome'`).

## Authoring a new animation

1. Read the bible, then the closest existing scene file — extend its
   builders rather than inventing new ones.
2. Author in the scene file for its placement; register it in
   `scenes/index.js` (`LIVE_ANIMATIONS` + `ANIMATIONS`) and give it a band
   in `klayRules.test.js`.
3. Iterate with the preview tool at a large `--px`, then at the placement's
   real px, in both page colours. Show the owner the sheet before wiring it.
4. Add its fingerprint to `klayFrozen.test.js` once approved.
5. Check it in the running app (the `verify` skill), light and dark; the
   preview tool's sheet is the side-by-side view of every animation.
6. Give `PixelKlay` a meaningful `label` when the animation carries meaning.

## Usage guidance

Klay appears in rare, meaningful moments — loaders, empty states, not-found,
the dashboard greeting, plan badges, the upsell — not on every surface. Keep
him scarce so he stays special. Words next to a loading Klay use the letter
wave (`ThinkingWave`).
