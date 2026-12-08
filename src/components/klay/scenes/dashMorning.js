import { BASE, LOOK_R, SWAY } from '../poses'
import { blink } from '../engine'
import { dip, insetEyes } from './lost'

// dashMorning — the Dashboard greeting's morning slot (one picked per visit
// by pickKlay). Rendered at px 2 at the right edge above the chat input, so
// Klay sits at the RIGHT of the canvas looking back left at the content:
// every frame is `facing: 'left'` (face() flips his body and eyes only — the
// sprout keeps its authored position and shading) and every prop is drawn
// on his left, as-is. No arms: every "hand" action is body contact.

// One canvas for all three, so the slot never changes size between visits:
// 32 columns of props to his left, no headroom (nothing rises above him).
export const MORNING_CANVAS = { w: 56, h: 28 }
const { w: W, h: H } = MORNING_CANVAS
export const KX = W - 24 // Klay's rest x; his front (left) edge is this column

export const F = (pose, x, ms, beat, layers) => ({ klay: { pose, x, facing: 'left' }, ms, beat, ...(layers && { layers }) })

// LEAN — SWAY: the sprout tips toward his front (left) as the body shifts in.
export const LEAN = SWAY
// PEER — turned fully toward the props: SWAY's forward-leaning sprout with
// LOOK_R's eyes, the front one inset off his silhouette edge (insetEyes) so
// it reads on the dark page. Derived on the 2×2 grid; poses.js stays verbatim.
export const PEER = insetEyes([...SWAY.slice(0, 12), ...LOOK_R.slice(12, 18), ...BASE.slice(18)])

// grid(w, h, paint) — a fine-resolution prop canvas painted point by point.
export const grid = (w, h, paint) => {
  const g = Array.from({ length: h }, () => Array(w).fill('.'))
  paint((x, y, c) => { if (x >= 0 && x < w && y >= 0 && y < h) g[y][x] = c })
  return g.map((r) => r.join(''))
}
// Bresenham line (bible §9).
export const line = (put, x0, y0, x1, y1, c) => {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0)
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1
  let err = dx + dy
  for (;;) {
    put(x0, y0, c)
    if (x0 === x1 && y0 === y1) return
    const e2 = 2 * err
    if (e2 >= dy) { err += dy; x0 += sx }
    if (e2 <= dx) { err += dx; y0 += sy }
  }
}
export const stamp = (put, art, ox, oy) =>
  art.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') put(ox + x, oy + y, c) }))
// crop helpers: show only part of a prop as it leaves or enters the canvas.
export const rightCols = (art, n) => art.map((r) => r.slice(r.length - n))
const bottomRows = (art, n) => art.slice(art.length - n)

// ---- sweep -----------------------------------------------------------------
// Sweeping a card clean. A broom leans against his front edge — the rod's
// top rests on his face's silhouette (implied grip, bible §10) — and he
// rocks it with his body: lean in, the bristles swing left across the card's
// edge and the dust puffs off; lean back, they swing home. Two strokes, then
// he peers at the clean card and settles.

// Bristles: honey with copper texture under a charcoal ferrule, flaring
// toward the floor.
const BRISTLES = [
  '...KKK...',
  '..hhhhh..',
  '.hhchchh.',
  '.hchhchh.',
  'hhchhchch',
  'hchhchhch',
  'hhhhhhhhh',
]
// broom(grip, foot) — rod from the ferrule up to the grip, both in canvas
// coords. The grip rests on his face's front edge just under the top of his
// head; it moves with him as he leans. The rod keeps one length (√113 ≈ 10.6)
// in both positions (bible §9): rest foot (24,20)→grip (31,12); stroke foot
// (21,19)→grip (29,12), so the swung bristles lift one pixel off the floor.
const broom = ([gx, gy], [fx, fy]) => {
  const ox = fx - 4 // layer origin: the bristles' left edge
  const oy = gy
  const art = grid(gx - ox + 1, fy + 1 + BRISTLES.length - oy, (put) => {
    line(put, fx - ox, fy - oy, gx - ox, 0, 'K')
    stamp(put, BRISTLES, 0, fy + 1 - oy)
  })
  return { art, x: ox, y: oy }
}
const BROOM_REST = broom([KX - 1, 12], [24, 20])
const BROOM_SWEEP = broom([KX - 3, 12], [21, 19])

// The card: cream face, mist edge, charcoal text, standing on the floor.
const CARD = [
  'SSSSSSSSSSSS',
  'SCCCCCCCCCCS',
  'SCKKKKKKCCCS',
  'SCCCCCCCCCCS',
  'SCKKKKCCCCCS',
  'SCCCCCCCCCCS',
  'SSSSSSSSSSSS',
]
const CARD_AT = { art: CARD, x: 7, y: H - CARD.length }
// Dust: 2-px mist specks on the card face and just above it. `dust(n)`
// keeps the first n; PUFF is a few specks thrown left off the card.
const SPECKS = [[14, 22], [10, 25], [13, 19], [8, 17]]
const dust = (n) => {
  const pts = SPECKS.slice(0, n)
  if (!pts.length) return []
  return [{ art: grid(12, 11, (put) => pts.forEach(([x, y]) => { put(x - 7, y - 17, 'S'); put(x - 6, y - 17, 'S') })), x: 7, y: 17 }]
}
const PUFF = { art: ['SS....', '....SS', '..SS..'], x: 0, y: 16 }

const sweepScene = (broomLayer, n, extra = []) => [CARD_AT, ...dust(n), broomLayer, ...extra]

export const sweep = {
  ...MORNING_CANVAS,
  frames: [
    F(BASE, KX, 1400, 'hold', sweepScene(BROOM_REST, 4)),
    F(blink(BASE), KX, 140, 'blink', sweepScene(BROOM_REST, 4)),
    F(PEER, KX, 800, 'hold', sweepScene(BROOM_REST, 4)), // eyes the dust
    F(LEAN, KX - 2, 200, 'act', sweepScene(BROOM_SWEEP, 2, [PUFF])), // stroke
    F(BASE, KX, 200, 'act', sweepScene(BROOM_REST, 2)), // and back
    F(LEAN, KX - 2, 200, 'act', sweepScene(BROOM_SWEEP, 0, [PUFF])), // stroke
    F(BASE, KX, 200, 'act', sweepScene(BROOM_REST, 0)),
    F(PEER, KX, 1000, 'hold', sweepScene(BROOM_REST, 0)), // clean
    F(BASE, KX, 900, 'hold', sweepScene(BROOM_REST, 0)),
    F(blink(BASE), KX, 140, 'blink', sweepScene(BROOM_REST, 0)),
    F(BASE, KX, 700, 'hold', sweepScene(BROOM_REST, 0)),
  ],
}

// ---- ship ------------------------------------------------------------------
// Sending a package. A taped box waits beside him. A first nudge (fake-out,
// bible §7) doesn't budge it; he peers at it, dips to wind up, and bumps it
// with his body — it slides off left with honey motion lines, hops, and is
// gone. A small lime check marks it sent. Then the next box drops in for
// tomorrow, so the loop seam is "box beside him" on both sides.

// Sand box, charcoal edge, copper tape down the flap, a honey label.
const BOX = [
  'KKKKKKKKKKKK',
  'KssssccssssK',
  'KssssccssssK',
  'KSSSSccSSSSK',
  'KssssssssssK',
  'KssssssssssK',
  'KsssssshhhsK',
  'KsssssshhhsK',
  'KssssssssssK',
  'KKKKKKKKKKKK',
]
const BOX_X = KX - 1 - BOX[0].length // one column of air between him and it
const BOX_Y = H - BOX.length
const box = (x, y = BOX_Y) => ({ art: BOX, x, y })
// Motion lines trail the box on its right (the side it is leaving from).
const LINES = ['hhhh', '....', '.hhh', '....', 'hhhh']
const lines = (bx, y = BOX_Y) => ({ art: LINES, x: bx + BOX[0].length + 1, y: y + 2 })
// CHECK — "sent", lime, 2px stroke so it reads at px 2.
export const CHECK = [
  '......ll',
  '.....ll.',
  'll..ll..',
  '.llll...',
  '..ll....',
]
const CHECKED = { art: CHECK, x: 4, y: 8 }

export const ship = {
  ...MORNING_CANVAS,
  frames: [
    F(BASE, KX, 1300, 'hold', [box(BOX_X)]),
    F(blink(BASE), KX, 140, 'blink', [box(BOX_X)]),
    F(BASE, KX, 600, 'hold', [box(BOX_X)]),
    F(LEAN, KX - 1, 200, 'act', [box(BOX_X)]), // a nudge...
    F(BASE, KX, 200, 'act', [box(BOX_X)]), // ...it doesn't budge
    F(PEER, KX, 700, 'hold', [box(BOX_X)]), // hm.
    F(dip(BASE), KX, 200, 'act', [box(BOX_X)]), // wind up
    F(LEAN, KX - 2, 200, 'act', [box(12), lines(12)]), // bump: it slides
    F(LEAN, KX - 1, 200, 'act', [box(3, BOX_Y - 2), lines(3, BOX_Y - 2)]), // hops
    F(BASE, KX, 200, 'act', [{ art: rightCols(BOX, 4), x: 0, y: BOX_Y }]), // gone
    F(PEER, KX, 900, 'hold', [CHECKED]), // sent
    F(BASE, KX, 700, 'hold', [CHECKED]),
    F(blink(BASE), KX, 140, 'blink', [CHECKED]),
    F(BASE, KX, 500, 'hold'),
    F(BASE, KX, 150, 'act', [{ art: bottomRows(BOX, 6), x: BOX_X, y: 0 }]), // the next one
    F(BASE, KX, 400, 'hold', [box(BOX_X)]),
  ],
}

// ---- sprout-columns --------------------------------------------------------
// Columns sprouting: the product metaphor, something small growing into
// shape. Three small kanban columns come up out of the ground on his left,
// one by one, each topped with a sprout like his own. The third pokes up and
// pauses (fake-out) before it rises. He watches, then gives a small,
// satisfied dip.

// A column: lime/olive sprout on a cream column with a mist edge, a sand
// header and charcoal card lines (3, 2, 1 — the blueprint's cadence).
const SPROUT = [
  '.ll.ll.',
  '..lol..',
  '...o...',
]
const column = (cards) => [
  ...SPROUT,
  'SSSSSSS',
  'SsssssS',
  'SSSSSSS',
  ...Array.from({ length: 3 }, (_, i) =>
    i < cards ? ['SCCCCCS', i % 2 ? 'SCKKCCS' : 'SCKKKCS'] : ['SCCCCCS', 'SCCCCCS']
  ).flat(),
  'SCCCCCS',
  'SSSSSSS',
]
const COLS = [column(3), column(2), column(1)]
const COL_X = [4, 13, 22]
// risen(i, n) — column i with only its top n rows above ground.
const risen = (i, n) => ({ art: COLS[i].slice(0, n), x: COL_X[i], y: H - n })
const FULL = COLS[0].length // 16
const NUB = SPROUT.length + 1 // just the sprout and the column's top edge
const HALF = 9
const grown = (k) => [0, 1, 2].slice(0, k).map((i) => risen(i, FULL))

export const sproutColumns = {
  ...MORNING_CANVAS,
  frames: [
    F(BASE, KX, 1200, 'hold'),
    F(PEER, KX, 200, 'act', [risen(0, NUB)]), // the first one pokes up
    F(PEER, KX, 200, 'act', [risen(0, HALF)]),
    F(PEER, KX, 600, 'hold', grown(1)),
    F(PEER, KX, 200, 'act', [...grown(1), risen(1, NUB)]),
    F(PEER, KX, 200, 'act', [...grown(1), risen(1, HALF)]),
    F(BASE, KX, 640, 'hold', grown(2)),
    F(BASE, KX, 200, 'act', [...grown(2), risen(2, NUB)]), // the third...
    F(BASE, KX, 700, 'hold', [...grown(2), risen(2, NUB)]), // ...waits
    F(BASE, KX, 200, 'act', [...grown(2), risen(2, HALF)]),
    F(BASE, KX, 500, 'hold', grown(3)),
    F(dip(BASE), KX, 200, 'act', grown(3)), // a small, satisfied dip
    F(BASE, KX, 1000, 'hold', grown(3)),
    F(blink(BASE), KX, 140, 'blink', grown(3)),
    F(BASE, KX, 600, 'hold', grown(3)),
  ],
}
