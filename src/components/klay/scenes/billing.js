import { BASE, LOOK_L, SPROUT_NUB, SPROUT_STEM, SPROUT_BUD, SPROUT_POP, CHEER_CROUCH, CHEER_HOP, CHEER_LAND } from '../poses'
import { blink } from '../engine'
import { dip, LOOK_R_IN } from './lost'

// billing — the plan badges in Settings › Billing (BillingSection renders
// `<PixelKlay animation={`tier-${tier}`} playOnce px={2}/>`). One-shots: the
// action pass plays once, then the badge rests on `playOnce.restFrom` and the
// runtime blinks Klay every 4–6 s (Ruling 7: layers never blink at rest).
// Default three-quarter-right facing, no arms; props are positioned layers.
//
// One canvas for all three, Klay at the same x, so switching plans never
// shifts the row: room on his left for the big mushroom (18 wide + 2 air),
// on his right for the small one (2 air + 14), which is also where Pro's
// sparkles sit, beside his head on his facing side. No headroom: the
// sparkles live in the empty corner right of his sprout.
export const BILLING_CANVAS = { w: 60, h: 28 }
const { h: H } = BILLING_CANVAS
export const KX = 20

const REST = (restFrom) => ({ playOnce: { restFrom, blinkEveryMs: [4000, 6000] } })
const F = (pose, ms, beat, layers) => ({ klay: { pose, x: KX }, ms, beat, ...(layers && { layers }) })

// ---- tier-free -------------------------------------------------------------
// Sprouting: the bible `sprout` one-shot. A bald rock grows a nub, a stem, a
// bud, overshoots into a full head of leaves, settles, blinks once it has
// settled — and rests there, sprout up. Free is the seedling plan.

// BODY_ONLY — the bible's bald rock (not in poses.js): SPROUT_NUB with the
// nub cleared. Derived; poses.js stays verbatim.
export const BODY_ONLY = SPROUT_NUB.map((r) => (/[mMk]/.test(r) ? r : '.'.repeat(r.length)))

const tierFree = {
  ...BILLING_CANVAS,
  ...REST(7),
  frames: [
    F(BODY_ONLY, 400, 'hold'),
    F(SPROUT_NUB, 140, 'act'),
    F(SPROUT_STEM, 140, 'act'),
    F(SPROUT_BUD, 140, 'act'),
    F(SPROUT_POP, 180, 'act'), // overshoot
    F(BASE, 300, 'hold'), // settles
    F(blink(BASE), 150, 'blink'),
    F(BASE, 600, 'hold'), // rest: standing, sprout up
  ],
}

// ---- tier-pro --------------------------------------------------------------
// Pro sparkle: the bible `cheer` bounce, twice — crouch, hop with eyes shut
// (brief, so it reads as delighted), land — while honey sparkles pop beside
// his head on his facing side. Big happy reactions get marks beside the head,
// never shock(). He rests proud and still, two sparkles still hanging there.

// The bible cheer bakes red hearts into the pose rows; Pro's marks are the
// house honey sparkles instead (the owner's pattern: 404 "?", night spark,
// sleep Z). Strip the hearts — they are never on Klay's own rows.
const noHearts = (p) => p.map((r) => r.replace(/r/g, '.'))
const HOP = blink(noHearts(CHEER_HOP))
const LAND = noHearts(CHEER_LAND)

// Sparkles, honey, fine resolution: a 4-point star (the night-focus spark)
// and a small cross; a single dot as the first glint.
export const STAR = ['..h..', '..h..', 'hh.hh', '..h..', '..h..']
const CROSS = ['.h.', 'hhh', '.h.']
const GLINT = ['h']
// Beside his head on the right: the star up by his sprout, the cross lower,
// level with the top of his head, out past his face.
const STAR_AT = (art = STAR) => ({ art, x: KX + 21 + (5 - art[0].length) / 2, y: 2 + (5 - art.length) / 2 })
const CROSS_AT = (art = CROSS) => ({ art, x: KX + 28 + (3 - art[0].length) / 2, y: 9 + (3 - art.length) / 2 })
const SPARKS = [STAR_AT(), CROSS_AT()]

const tierPro = {
  ...BILLING_CANVAS,
  ...REST(9),
  frames: [
    F(BASE, 300, 'hold'),
    F(CHEER_CROUCH, 110, 'act'),
    F(HOP, 160, 'blink', [STAR_AT(GLINT)]), // hop: eyes shut, a glint
    F(LAND, 120, 'act', [STAR_AT(CROSS)]),
    F(BASE, 250, 'hold', [STAR_AT()]),
    F(CHEER_CROUCH, 110, 'act', [STAR_AT()]),
    F(HOP, 160, 'blink', [STAR_AT(), CROSS_AT(GLINT)]), // again
    F(LAND, 120, 'act', [STAR_AT(), CROSS_AT()]),
    F(BASE, 300, 'hold', SPARKS),
    F(BASE, 600, 'hold', SPARKS), // rest: proud, sparkles hanging
  ],
}

// ---- tier-team -------------------------------------------------------------
// Flanked by two mushrooms: the owner-approved `duo` teammate (copper cap,
// cream spots, mist-edged cream stem, ink eyes, stubby feet), at two sizes.
// The big one pops up out of the ground behind him; he glances back at it;
// the small one pops up in front; he glances over, gives a little nod, and
// the three rest together. The small one blinks once in the pass, in its own
// colours (Ruling 7); at rest only Klay blinks.

// Same construction as empty.js's mushroom() (kept local — scene files are
// independent; dedupe in T13): author on the 2×2 logical grid, double, then
// edge the stem and feet — a cream pixel beside transparency, or on the
// soles, becomes mist. The cap is copper and needs no edge.
const dbl = (rows) => rows.flatMap((r) => { const s = [...r].map((c) => c + c).join(''); return [s, s] })
const mushroom = (cap, stem) => {
  const g = dbl([...cap, ...stem]).map((r) => [...r])
  const at = (y, x) => g[y]?.[x] ?? '.'
  const top = cap.length * 2
  const last = g.length - 1
  return g.map((r, y) =>
    r.map((c, x) => (y >= top && c === 'C' && (at(y, x - 1) === '.' || at(y, x + 1) === '.' || y === last) ? 'S' : c)).join('')
  )
}

// BIG — 9×8 logical (18×16 fine), stands on his left and faces right, at
// him: a 6-wide stem under the cap's right side, eyes shifted right with a
// cream cell outside each.
const BIG_CAP = ['..ccccc..', '.ccccCcc.', 'cccCccccc', 'ccccccccc']
const BIG_STEM = ['..CCCCCC.', '..CCkCkC.', '..CCCCCC.', '..CC..CC.']
export const BIG = mushroom(BIG_CAP, BIG_STEM)

// SMALL — 7×6 logical (14×12 fine), stands on his right and faces left, at
// him: a shorter stem, eyes tucked right under the cap, shifted left.
const SMALL_CAP = ['..ccc..', '.ccCcc.', 'ccccccc']
const smallStem = (eyes) => [eyes, '.CCCCCC', '.CC..CC']
export const SMALL = mushroom(SMALL_CAP, smallStem('.CkCkCC'))
const SMALL_BLINK = mushroom(SMALL_CAP, smallStem('.CCCCCC'))

const BIG_X = KX - 2 - 18 // 0
const SMALL_X = KX + 24 + 2 // 46
// rise(art, x, shown) — popping up out of the ground: only its top `shown`
// rows, standing on the floor, with a mist soil line where it breaks the
// ground (its bottom row) — also the edge that keeps the cream spots legible.
const soil = (rows) => [...rows.slice(0, -1), rows.at(-1).replace(/[^.]/g, 'S')]
const rise = (art, x, shown = art.length) =>
  ({ art: shown < art.length ? soil(art.slice(0, shown)) : art, x, y: H - shown, eyes: true })
const big = (shown) => rise(BIG, BIG_X, shown)
const small = (shown, art = SMALL) => rise(art, SMALL_X, shown)

const tierTeam = {
  ...BILLING_CANVAS,
  ...REST(9),
  frames: [
    F(BASE, 300, 'hold'),
    F(BASE, 150, 'act', [big(6)]), // a cap breaks the ground behind him
    F(LOOK_L, 150, 'act', [big(12)]), // he glances back
    F(LOOK_L, 200, 'act', [big()]), // up
    F(LOOK_R_IN, 150, 'act', [big(), small(6)]), // another, in front
    F(LOOK_R_IN, 200, 'act', [big(), small()]),
    F(dip(BASE), 200, 'act', [big(), small()]), // a little nod
    F(BASE, 300, 'hold', [big(), small()]),
    F(BASE, 140, 'hold', [big(), small(SMALL.length, SMALL_BLINK)]), // the small one blinks
    F(BASE, 600, 'hold', [big(), small()]), // rest: the three of them
  ],
}

export { tierFree, tierPro, tierTeam }
