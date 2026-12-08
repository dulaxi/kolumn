# Klay remake — the app adopts the bible Klay

Date: 2026-12-06 · Branch: `feat/klay-remake` (worktree `.claude/worktrees/klay-remake`)

## Intent

The Klay FM bible Klay (`docs/klay-bible.md`) is now the only Klay. The owner's
words: "everything should follow this from now on … these are the animations
we're going to use on our website, and scratch the old one. The styling, the
Bible, everything."

The app still ships the old, flat 12×11 Klay in 23 live animations. Every one of
them is remade with the new Klay, keeping each animation's *idea* (what it says
in the place it appears) and redrawing everything else to the bible. The old
sprite, its palette and its unused animations are deleted.

Success: every Klay a user can see in the app is the bible Klay, moves by the
bible's rules, and sits correctly in its slot in both themes.

## Goals

1. Port the bible Klay engine into `src/components/klay/`: 12×14 art doubled to
   24×28, the six-colour Klay palette (`o l O m M k`), the eye transforms
   (`blink`, `droop`, `shut`, `shock`) and the three facings (`front`, `mirror`,
   default three-quarter right).
2. Rewrite `PixelKlay` (and `KlayStatic`) to draw single-resolution frames of
   variable width (24 by default, wider when a prop needs room), at any integer
   scale.
3. Re-author all 23 live animations (inventory below), in order, group by group,
   each group reviewed by the owner before the next starts.
4. Re-fit every placement so the taller Klay sits right (spacing, offsets,
   station sizes), in light and dark.
5. Delete the old sprite data, old palette entries nothing uses, and the 11
   animations nothing renders.
6. Regenerate the marketing Open Graph images (`npm run og`) once the art lands.

## Non-goals

- The Kolumn logo / sprout mark (`KolumnLogo.jsx`, `KolumnLockup.jsx`). It draws
  its own sprout and only cites `klayAnimations.js` in a comment. Brand change is
  a separate decision.
- Klay FM channel scenes (the `klay` branch, `klay-fm/`). Another session owns that.
- New Klay placements. Only existing slots get new art.
- Porting all 18 bible animations. Only what the 23 need is brought in (poses,
  transforms, facings, prop helpers). The library file is kept as reference.

## Anti-goals (failure even if it "works")

- Breaking a bible rule: mauve on a prop; `k` used for anything but eyes;
  `shock()` (square eyes) for anything but damage or alarm; a blink that is a
  dash instead of the eyeless face; tweening or more than ~6 fps.
- Loops that read as busy. The default state of every non-loader animation is
  Klay *holding still*.
- A visible layout jump or clipped sprite anywhere Klay renders.
- Two sources of truth for Klay's art or palette after the switch.

## Constraints

- **Bible is canonical** on character; the old repo sprite is not to be cited.
- **Timing (owner's decision):**
  - Loader (`tap`): **short, 1–2 s** loop. It is the event.
  - Everything else: **medium, 4–8 s**, still-first. ~70–80% of the loop is a
    held pose with 1–2 scattered blinks (120–160 ms, eyeless face); the action
    itself is ~1 s; long loops may use a fake-out (bible §7). Durations per frame,
    never a frame rate.
  - `tier-*` keep `playOnce` (one pass, rest on the last frame).
- **Facing (my call, owner did not object):** default three-quarter right; use
  `mirror` where Klay sits at the right edge looking back at content (dashboard
  slot above the chat input). Facings follow bible §5 exactly: the sprout, its
  shading and non-Klay props never flip.
- **Palette merge.** Bible keys win for Klay (`o l O m M k`). Bible gear keys
  (`d`, `b`, `B`, `w`, `r`) collide with app prop keys (`b`/`B` blueprint blue,
  `w` cream). Resolve by giving the app's prop colours keys that do not collide,
  and keep the bible's meanings. Every colour stays a design token already in the
  palette or `src/index.css`; no new hex values beyond the bible's own.
- **Mixed resolution:** Klay is always on the 2×2 grid; props may use true
  24×28 pixels (bible §2).
- **Props are layers**, not baked into pose rows (bible §10 debt): a frame is
  a Klay pose + positioned prop layers, composed at render. Mirroring therefore
  flips Klay only.
- **No arms (owner's decision, 2026-12-06, after seeing both).** The base
  sprite is unchanged. Hand actions (`sweep`, `push-card`, `checklist`,
  `tick-sweep`, `box-lid`, `ship`, `lamplight`, `handshake`) are staged as
  body contact: leaning, nudging with his side, a prop resting against him and
  rocked, a bump. Bible §10's "implied grip" stands.
- **Teammates are mushrooms (owner's decision, 2026-12-06, from four sketched
  options).** Copper cap with cream spots, cream stem, two ink eyes on the
  stem, two stubby cream feet; authored on the same 2×2 logical grid as Klay,
  smaller than him (big ≈ 9×8 logical, small ≈ 7×6). Neighbours from his mossy
  world, never mauve, no sprout. Used by `duo` (one mushroom arrives) and
  `tier-team` (two mushrooms, big and small, flank him). Mushrooms face Klay;
  they blink with the same eyeless rule. `k` stays "eyes only", now on any
  character, never on props. Their cream must keep a visible edge on the cream
  page (outline or cap shadow), checked at slot size.
- **Upsell scenes act on arrival (my call).** `converse`, `tick-sweep` and
  `handshake` are stations on a ~16 s guided tour (`DWELL_MS` 4200 per stop),
  so they are exempt from still-first: the action starts within ~0.5 s of the
  loop's start and the loop stays ≤ 4.2 s. `DWELL_MS` and `TRAVEL_MS` are
  unchanged. `converse` is shared with the chat empty state, which inherits
  the same early-action timing.
- **Tier badges are one-shots, then a living rest (my call).** `tier-*` open
  with the action (≤ 2 s), then rest. "Rest" is no longer a frozen frame:
  after the pass, Klay holds the resting pose and blinks every ~4–6 s.
  `playOnce` becomes "play once, then rest with blinks"; reduced motion still
  freezes on the resting frame.
- **Fixed colours, not theme-swapped (my call).** As today, Klay and props are
  fixed hex values from the bible palette and the existing app palette; they
  look the same on light and dark pages. "Both themes" means contrast and
  placement are checked on both, not that colours change.
- **Frames may be taller as well as wider (my call).** Klay's 28 rows are fully
  used, so headroom for bubbles, moon, lamp glow, sparkles and lifts is added
  *above* him. Every frame is bottom-anchored: Klay's feet sit on the frame's
  bottom row, and placements position by the feet, so taller frames grow
  upward and never shift him. Each placement reserves the tallest frame its
  animations use, so nothing jumps between frames.
- **Reduced motion**: unchanged contract — `PixelKlay` freezes on a resting frame
  under `useReducedMotion()`; `KlayJourney` parks him as today.
- **Accessibility**: `role="img"` + `aria-label` unchanged.
- **Concurrency:** another session edits the main checkout (including
  `klayAnimations.js` and `.claude/skills/klay/SKILL.md`). All work happens in
  this worktree; merge conflicts are resolved at merge time, not by touching the
  main checkout.

## Approaches considered

- **A. Port the engine; animations as pose + layer sequences in code (chosen).**
  Bible-faithful transforms and facings, editable as code, reduced-motion
  aware, cheap future animations. Most up-front work.
- **B. Pre-render sprite sheets/GIFs.** Simple runtime; loses facings/eye
  transforms, every tweak is a re-render, themes can't recolour.
- **C. Keep the old engine, swap art.** Impossible: hard-wired 12×11 grid and
  colliding palette.

Owner picked A.

## Inventory — the 23, in build order

Groups are reviewed one at a time, in this order.

| # | Group | Animation | Where | Current scale | Idea to keep |
|---|---|---|---|---|---|
| 1 | Loader | `tap` | `BoardView` (6), `RouteLoadingShell` (8) | 6 / 8 | Klay taps, waiting — short loop |
| 2 | Lost | `look` | `NotFoundState` (5 inline, 8 on `NotFoundPage`) | 5 / 8 | Looking around for something |
| 3 | Empty states | `converse` | Chat list empty state; Pro upsell stop 1 | 9 / 7 | Klay speaks, a reply comes back |
| | | `blueprint` | Builder empty state | 9 | A plan unrolls into three columns |
| | | `duo` | Workspace empty state | 9 | A mushroom teammate arrives beside him |
| 4 | Dashboard · morning | `sweep`, `ship`, `sprout-columns` | `DashboardPage` greeting slot | 6 | Sweeping a card clean · sending a package · columns sprouting |
| 5 | Dashboard · afternoon | `push-card`, `flow`, `progress` | " | 6 | Pushing a card · cards flowing · a bar filling |
| 6 | Dashboard · evening | `checklist`, `box-lid`, `last-move` | " | 6 | Ticking a list · closing a box · the day's last move |
| 7 | Dashboard · night | `lamplight`, `night-focus`, `moonsleep` | " | 6 | Working by a lamp · late focus · asleep under the moon |
| 8 | Billing | `tier-free`, `tier-pro`, `tier-team` | `BillingSection`, `playOnce` | 5 | Sprouting · Pro sparkle · flanked by two mushrooms |
| 9 | Pro upsell | `tick-sweep`, `handshake`, `scurry` (+ `converse` from group 3, + `UPSELL_REST_PROPS` stills) | `UpsellStep` / `KlayJourney` / `KlayStatic` | 7 | Ticking three to-dos · two nodes connecting · walking between stops |

`scurry`'s step cadence is locked to `KlayJourney`'s travel timing (150 ms per
step, `steps(8)` over 1200 ms); the new walk must keep that cadence or retune
both together. The pixel width/height constants in `UpsellStep` derive from the
grid and must follow the new dimensions.

The 11 never-rendered animations (`idle` excepted if the engine needs it as a
fallback) — `blink walk hop grow wilt sleep delight sit deliver connect` — are
deleted, not remade.

## Review loop (owner's process)

For each group, before it is wired into a page: an animated preview the owner
can watch (each animation playing at its slot size, light and dark) plus a
frame sheet like the 2026-12-06 contact sheet. Owner approves or redirects;
only then does the next group start. Previews are scratch output, not
artifacts and not committed.

## Reference material

- `docs/klay-bible.md` — rules (canonical).
- The owner's library `sprite-animations.js` (handoff, 81,611 bytes;
  `klay-fm/handoff/files/` in the main checkout, untracked). Source of the 12×14
  poses, `M`/`O` shading, eye transforms and facing functions to port. **My
  call:** commit a copy at `docs/klay/reference/sprite-animations.js` so the
  branch is self-contained.
- The 2026-12-06 contact sheet of the 23 current animations (scratch) —
  the record of each animation's idea.

## Left to the builder

- Module layout inside `src/components/klay/` and the exact API of the
  pose/layer composer, as long as `<PixelKlay animation scale playOnce paused
  label className>` keeps working for callers.
- Per-placement scale values after re-fit (preserve the visual footprint first,
  then adjust by eye).
- Which non-colliding keys the app's prop colours take.
- Test strategy: keep or rewrite the 8 Klay test files so they assert the new
  invariants (frame widths, `k` only as eyes, no mauve outside Klay, loop
  durations inside the timing bands, every live animation name exists).
- Updating `.claude/skills/klay/SKILL.md` and the bible's "Divergence" appendix
  once the switch lands (the divergence is then resolved).
