import { BASE, LOOK_L, WALK_L, WALK_R } from '../poses'
import { blink } from '../engine'
import { dip, LOOK_R_IN } from './helpers'
import { converse } from './empty'
import { grid, line } from './dashMorning'

// upsell — the onboarding Pro tour (UpsellStep, px 2). One Klay scurries
// between three feature cards and performs each card's scene:
//   converse   — "Chat with your boards"   (empty.js, owner-approved)
//   tick-sweep — "Agentic moves"
//   handshake  — "Connect your tools"
// Every stop is authored on the 44×36 station box itself, Klay at x 10 —
// exactly where KlayJourney bottom-centres the 24-wide walk — so arrival,
// performance and departure share one floor and one spot. Upsell band
// (klayRules): act within 500 ms of arrival, whole loop under the 4.2 s
// dwell. Default three-quarter-right facing, no arms: body contact only.

export const UPSELL_CANVAS = { w: 44, h: 36 }
const { w: W, h: H } = UPSELL_CANVAS
const KX = (W - 24) / 2 // 10 — Klay's spot; his face's front edge is column 33

const F = (pose, x, ms, beat, layers, lift) => ({
  klay: { pose, x, ...(lift && { lift }) },
  ms,
  beat,
  ...(layers && { layers }),
})

// SPARK — a small honey twinkle, the house mark for "done" beside his head.
const SPARK = [
  '..h..',
  '..h..',
  'hh.hh',
  '..h..',
  '..h..',
]

// ---- scurry ----------------------------------------------------------------
// The bible walk between stops: WALK_L / WALK_R at 150 ms, locked to
// KlayJourney's steps(8) over 1200 ms so each footfall lands on a glide step.
// The journey always walks left→right (the wrap re-enters from the left), so
// he keeps the default right facing. Bare 24×28 canvas; the box centres it.
export const scurry = {
  w: 24,
  h: 28,
  frames: [
    { klay: { pose: WALK_L, x: 0 }, ms: 150, beat: 'act' },
    { klay: { pose: WALK_R, x: 0 }, ms: 150, beat: 'act' },
  ],
}

// ---- tick-sweep ------------------------------------------------------------
// Agentic moves: three to-dos done in one go. A cream to-do list stands
// flush against his front. He arrives, crouches, springs up along its edge
// and slides back down it — each box gets a lime check as his body sweeps
// past (top, middle, bottom, 550 ms for all three). He lands, looks the
// list over, and a honey twinkle pops beside his head.

// The list: cream face, mist edge, charcoal clip; three charcoal 3×3 boxes,
// each with a charcoal text line.
const LIST_W = 10
const LIST_H = 24
const BOX_Y = [4, 10, 16] // box tops, list coords
const TEXT = [3, 2, 3]
const LIST_ART = grid(LIST_W, LIST_H, (put) => {
  for (let y = 1; y < LIST_H; y++)
    for (let x = 0; x < LIST_W; x++)
      put(x, y, y === 1 || y === LIST_H - 1 || x === 0 || x === LIST_W - 1 ? 'S' : 'C')
  for (let x = 3; x <= 6; x++) { put(x, 0, 'K'); put(x, 1, 'K') } // clip
  BOX_Y.forEach((by, i) => {
    for (let y = by; y < by + 3; y++)
      for (let x = 2; x < 5; x++) put(x, y, x === 3 && y === by + 1 ? 'C' : 'K')
    for (let x = 6; x < 6 + TEXT[i]; x++) put(x, by + 1, 'K')
  })
})
const LX = KX + 24 // 34: flush with his front
const LY = H - LIST_H // 12
const LIST = { art: LIST_ART, x: LX, y: LY }

// TICK — a 2-px lime stroke with an olive underside (lime alone washes out
// on the cream sheet at px 2), overflowing its box like a pen stroke.
const TICK_STROKE = [
  '....ll',
  'l..ll.',
  'llll..',
  '.ll...',
  '......',
]
const TICK = TICK_STROKE.map((r, y, rows) =>
  [...r].map((c, x) => (c === '.' && rows[y - 1]?.[x] === 'l' ? 'o' : c)).join('')
)
const tick = (i) => ({ art: TICK, x: LX + 1, y: LY + BOX_Y[i] - 1, tick: true })
const ticked = (n, extra = []) => [LIST, ...[0, 1, 2].slice(0, n).map(tick), ...extra]
const DONE = { art: SPARK, x: 36, y: 4, part: 'spark' }

export const tickSweep = {
  ...UPSELL_CANVAS,
  frames: [
    F(BASE, KX, 250, 'hold', ticked(0)), // arrives
    F(dip(BASE), KX, 150, 'act', ticked(0)), // crouch
    F(BASE, KX, 200, 'act', ticked(1), 6), // springs up the edge: one
    F(BASE, KX, 150, 'act', ticked(2), 2), // slides down: two
    F(dip(BASE), KX, 200, 'act', ticked(3)), // lands: three
    F(LOOK_R_IN, KX, 900, 'hold', ticked(3)), // looks it over
    F(blink(LOOK_R_IN), KX, 140, 'blink', ticked(3)),
    F(LOOK_R_IN, KX, 500, 'hold', ticked(3)),
    F(BASE, KX, 200, 'act', ticked(3, [DONE])), // done
    F(BASE, KX, 900, 'hold', ticked(3, [DONE])),
    F(BASE, KX, 400, 'hold', ticked(3)),
  ],
}

// ---- handshake -------------------------------------------------------------
// Connect your tools: two nodes, one link. A honey node stands behind him
// and a blueprint-blue node in front, each a little plug with a cream port
// and a charcoal cable stub. He backs into the honey one — its cable flicks
// up over his head; he bumps the blue one — its cable flicks up to meet it,
// and the link snaps shut with a honey spark. Both ports light lime. He
// glances at each end, blinks, settles. No arms: two body bumps.

// node(body, base, port) — 8×8: charcoal cable stub, round body, a 2×2
// port (cream off, lime lit), a darker base (copper under honey, charcoal
// under blue — pale `U` vanishes on the cream page).
const node = (b, base, port) => [
  '...KK...',
  `.${b.repeat(6)}.`,
  b.repeat(8),
  `${b.repeat(3)}${port}${port}${b.repeat(3)}`,
  `${b.repeat(3)}${port}${port}${b.repeat(3)}`,
  b.repeat(8),
  `.${b.repeat(6)}.`,
  `..${base.repeat(4)}..`,
]
const NODE_W = 8
const NODE_H = 8
const NODE_Y = H - NODE_H // 28
// One column of air on each side of him; a one-column lean (x 9 back, x 11
// forward) puts his body flush against the node.
const LEFT_X = KX - 1 - NODE_W // 1
const RIGHT_X = KX + 24 + 1 // 35
const nodes = (port) => [
  { art: node('h', 'c', port), x: LEFT_X, y: NODE_Y, part: 'node' },
  { art: node('u', 'K', port), x: RIGHT_X, y: NODE_Y, part: 'node' },
]
const OFF = nodes('C')
const LIT = nodes('l')

// The link: a quadratic Bézier (bible §9) from the honey stub's top, up over
// his sprout, down to the blue stub's top, drawn as Bresenham segments on a
// full-canvas layer. `from`/`to` (0–1) draw part of it — each half flicks up
// separately before they meet.
const P0 = [LEFT_X + 3, NODE_Y - 1]
const P2 = [RIGHT_X + 4, NODE_Y - 1]
const P1 = [(P0[0] + P2[0]) / 2, -24] // peak y ≈ 2, clear of the sprout tip (row 8)
const STEPS = 32
const at = (t) =>
  [0, 1].map((k) => Math.round((1 - t) ** 2 * P0[k] + 2 * (1 - t) * t * P1[k] + t ** 2 * P2[k]))
const cable = (from, to, part) => ({
  art: grid(W, H, (put) => {
    const a = Math.round(from * STEPS), b = Math.round(to * STEPS)
    for (let i = a; i < b; i++) {
      const [x0, y0] = at(i / STEPS), [x1, y1] = at((i + 1) / STEPS)
      line(put, x0, y0, x1, y1, 'K')
    }
  }),
  x: 0,
  y: 0,
  part,
})
const LEFT_HALF = cable(0, 0.44, 'cable')
const RIGHT_HALF = cable(0.56, 1, 'cable')
const LINK = cable(0, 1, 'link')
const [PEAK_X, PEAK_Y] = at(0.5)
const SNAP = { art: SPARK, x: PEAK_X - 2, y: PEAK_Y - 2, part: 'spark' }
// The spark's centre is transparent, so the link shows through it.
const linked = (spark) => [...LIT, LINK, ...(spark ? [SNAP] : [])]

export const handshake = {
  ...UPSELL_CANVAS,
  frames: [
    F(BASE, KX, 250, 'hold', OFF), // arrives between them
    F(BASE, KX - 1, 200, 'act', [...OFF, LEFT_HALF]), // backs into honey: flick
    F(BASE, KX, 150, 'act', [...OFF, LEFT_HALF]),
    F(BASE, KX + 1, 200, 'act', [...OFF, LEFT_HALF, RIGHT_HALF]), // bumps blue: flick
    F(BASE, KX, 200, 'act', linked(true)), // snap!
    F(BASE, KX, 500, 'hold', linked(true)),
    F(LOOK_L, KX, 600, 'hold', linked(false)), // glances back at honey
    F(LOOK_R_IN, KX, 600, 'hold', linked(false)), // ...and on at blue
    F(blink(LOOK_R_IN), KX, 140, 'blink', linked(false)),
    F(LOOK_R_IN, KX, 300, 'hold', linked(false)),
    F(BASE, KX, 900, 'hold', linked(false)), // settles
  ],
}

// ---- resting props -----------------------------------------------------------
// While Klay is away a card shows its scene's resting props (KlayStatic),
// crossfading with the scene as he arrives or leaves — so each REST entry is
// one of the scene's frames minus Klay, in station-box coordinates:
//   chat    — converse's LAST frame (owner: the card keeps both bubbles after
//             he leaves; they clear when he returns and converse restarts)
//   agentic — tick-sweep's FIRST frame (three empty boxes waiting for him)
//   tools   — handshake's FIRST frame (two unlinked nodes)
//
// boxOffset(anim) — where KlayJourney's BoxedKlay draws a scene's canvas
// inside the box: bottom-centred. Shared by the rest props and the tests so
// the two can't drift. Every stop is authored at exactly the box size, so
// today the offset is (0, 0); deriving it keeps a future smaller scene honest.
export const boxOffset = (anim) => ({ x: (W - anim.w) / 2, y: H - anim.h })
const restOf = (anim, frame) => {
  const { x: ox, y: oy } = boxOffset(anim)
  return (frame.layers ?? []).map((l) => ({ ...l, x: l.x + ox, y: l.y + oy }))
}

export const REST_FRAME = { chat: 'last', agentic: 'first', tools: 'first' }
const pick = (anim, which) => (which === 'last' ? anim.frames.at(-1) : anim.frames[0])

export const UPSELL_REST = {
  chat: restOf(converse, pick(converse, REST_FRAME.chat)),
  agentic: restOf(tickSweep, pick(tickSweep, REST_FRAME.agentic)),
  tools: restOf(handshake, pick(handshake, REST_FRAME.tools)),
}
