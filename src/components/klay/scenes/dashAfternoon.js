import { BASE } from '../poses'
import { blink } from '../engine'
import { dip } from './lost'
import { MORNING_CANVAS, KX, F, LEAN, PEER, rightCols } from './dashMorning'

// dashAfternoon — the Dashboard greeting's afternoon slot (one picked per
// visit by pickKlay). Same perch and canvas as dashMorning: 56×28 at px 2,
// Klay at x 32 on the right edge looking back left at the content, every
// frame `facing: 'left'`, every prop on his left drawn as-is. No headroom —
// the slot has exactly 16px to the greeting. No arms: every push is a lean.

const { h: H } = MORNING_CANVAS
const leftCols = (art, n) => art.map((r) => r.slice(0, n))

// ---- push-card -------------------------------------------------------------
// Moving a card one column over. A kanban card stands in his column, a faint
// divider to its left. He leans in and it slides — then snags on the divider
// (fake-out, bible §7). He steps back, peers, winds up with a dip, and bumps
// it with his body: it skates over the divider into the next column and
// settles. He looks it over and holds.

// The card: cream face, mist edge, a honey label, charcoal text dashes.
const CARD = [
  'SSSSSSSSSSSS',
  'ShhhhCCCCCCS',
  'SCCCCCCCCCCS',
  'SCKKKKKKKCCS',
  'SCCCCCCCCCCS',
  'SCKKKKCCCCCS',
  'SCCCCCCCCCCS',
  'SSSSSSSSSSSS',
]
const CARD_Y = H - CARD.length
const card = (x) => ({ art: CARD, x, y: CARD_Y })
const CARD_HOME = KX - 1 - CARD[0].length // 19: one column of air before him
const CARD_DONE = 2 // centred in the left-hand column
// The column divider: a 1px mist rule, dashed so it stays quiet behind the card.
const DIV_X = 16
const DIVIDER = { art: Array.from({ length: 20 }, (_, i) => (i % 3 === 2 ? '.' : 'S')), x: DIV_X, y: H - 20 }
// Speed lines trail the card on its right as it skates.
const SKATE = ['SSS', '...', '.SS', '...', 'SSS']
const skate = (x) => ({ art: SKATE, x: x + CARD[0].length + 1, y: CARD_Y + 2 })

const pushScene = (x, extra = []) => [DIVIDER, card(x), ...extra]

export const pushCard = {
  ...MORNING_CANVAS,
  frames: [
    F(BASE, KX, 1300, 'hold', pushScene(CARD_HOME)),
    F(blink(BASE), KX, 140, 'blink', pushScene(CARD_HOME)),
    F(PEER, KX, 700, 'hold', pushScene(CARD_HOME)), // eyes the card
    F(LEAN, KX - 2, 200, 'act', pushScene(CARD_HOME - 1)), // leans in: it slides...
    F(LEAN, KX - 3, 200, 'act', pushScene(CARD_HOME - 2)), // ...and snags on the divider
    F(BASE, KX, 700, 'hold', pushScene(CARD_HOME - 2)), // stuck
    F(PEER, KX, 600, 'hold', pushScene(CARD_HOME - 2)), // hm.
    F(dip(BASE), KX, 200, 'act', pushScene(CARD_HOME - 2)), // wind up
    F(LEAN, KX - 2, 200, 'act', pushScene(10, [skate(10)])), // bump: over the line
    F(LEAN, KX - 1, 200, 'act', pushScene(CARD_DONE + 1)), // (no lines: they'd sit on the divider)
    F(BASE, KX, 200, 'act', pushScene(CARD_DONE)), // settles
    F(PEER, KX, 900, 'hold', pushScene(CARD_DONE)), // in its new column
    F(BASE, KX, 800, 'hold', pushScene(CARD_DONE)),
    F(blink(BASE), KX, 140, 'blink', pushScene(CARD_DONE)),
    F(BASE, KX, 500, 'hold', pushScene(CARD_DONE)),
  ],
}

// ---- flow ------------------------------------------------------------------
// Work flowing. A lane runs along the floor in front of him and three small
// cards ride it leftward, out toward the board, one whole-pixel step per slow
// beat — each slides out from beside him, travels the lane and leaves the
// canvas on the left. His head follows: near (BASE) as one comes out, far
// (PEER) as it travels. Once the lane stalls with a card half out (fake-out);
// he gives it a nudge with his body and the flow resumes.

// Mini cards, one label hue each so the eye can follow a single card.
const mini = (c) => ['SSSSSSS', `S${c}${c}CCCS`, 'SCKKKCS', 'SCCCCCS', 'SSSSSSS']
const MINIS = [mini('h'), mini('l'), mini('c')]
const MINI_W = 7
const MINI_Y = H - 1 - MINIS[0].length // riding on the lane
const LANE_END = KX - 1 // cards come out one column clear of his front
const LANE = { art: ['S'.repeat(LANE_END)], x: 0, y: H - 1 }
const STEP = 4 // px per beat
const GAP = 12 // card pitch: 3 cards × 12 = one 36-px loop
// lane(t) — the lane at beat t (0–8): card i has travelled (STEP·t + GAP·i)
// mod 36 px from the lane's end, cropped where it is still coming out or
// already leaving.
const lane = (t) => [
  LANE,
  ...MINIS.flatMap((art, i) => {
    const x = LANE_END - ((STEP * t + GAP * i) % (3 * GAP))
    if (x >= LANE_END || x + MINI_W <= 0) return []
    if (x < 0) return [{ art: rightCols(art, MINI_W + x), x: 0, y: MINI_Y }]
    if (x + MINI_W > LANE_END) return [{ art: leftCols(art, LANE_END - x), x, y: MINI_Y }]
    return [{ art, x, y: MINI_Y }]
  }),
]

export const flow = {
  ...MORNING_CANVAS,
  frames: [
    F(BASE, KX, 1000, 'hold', lane(0)),
    F(BASE, KX, 600, 'hold', lane(1)), // one comes out
    F(PEER, KX, 600, 'hold', lane(2)), // and he follows it
    F(PEER, KX, 600, 'hold', lane(3)),
    F(blink(PEER), KX, 140, 'blink', lane(3)),
    F(BASE, KX, 600, 'hold', lane(4)), // the next one comes out...
    F(BASE, KX, 700, 'hold', lane(4)), // ...and sticks
    F(LEAN, KX - 1, 200, 'act', lane(4)), // a nudge
    F(BASE, KX, 600, 'hold', lane(5)), // flowing again
    F(PEER, KX, 600, 'hold', lane(6)),
    F(BASE, KX, 600, 'hold', lane(7)),
    F(PEER, KX, 600, 'hold', lane(8)),
  ],
}

// ---- progress --------------------------------------------------------------
// A bar filling. A progress bar floats beside him on his left: sand
// track, charcoal edge, lime fill with an olive underside. It fills in a few
// steps while he watches, then stalls one short of done (fake-out). He peers,
// bumps its end with his body, it completes, and he gives a small satisfied
// dip.

const BAR_W = 24
const BAR_IN = BAR_W - 2 // 22 px of track
const BAR_X = KX - 2 - BAR_W // 6: two columns of air, so it never reads as held
const BAR_Y = 17 // beside his body, below the eye line
const bar = (n) => ({
  art: [
    'K'.repeat(BAR_W),
    ...['l', 'l', 'l', 'o'].map((f) => `K${f.repeat(n)}${'s'.repeat(BAR_IN - n)}K`),
    'K'.repeat(BAR_W),
  ],
  x: BAR_X,
  y: BAR_Y,
})
const ALMOST = 18

export const progress = {
  ...MORNING_CANVAS,
  frames: [
    F(BASE, KX, 1100, 'hold', [bar(0)]),
    F(blink(BASE), KX, 140, 'blink', [bar(0)]),
    F(PEER, KX, 500, 'hold', [bar(0)]),
    F(PEER, KX, 200, 'act', [bar(4)]), // it starts
    F(PEER, KX, 700, 'hold', [bar(8)]),
    F(PEER, KX, 200, 'act', [bar(12)]),
    F(BASE, KX, 700, 'hold', [bar(15)]),
    F(BASE, KX, 200, 'act', [bar(ALMOST)]),
    F(BASE, KX, 900, 'hold', [bar(ALMOST)]), // ...and stalls
    F(PEER, KX, 600, 'hold', [bar(ALMOST)]), // hm.
    F(LEAN, KX - 2, 200, 'act', [bar(ALMOST)]), // bumps its end
    F(BASE, KX, 200, 'act', [bar(BAR_IN)]), // done
    F(dip(BASE), KX, 200, 'act', [bar(BAR_IN)]), // a small, satisfied dip
    F(BASE, KX, 900, 'hold', [bar(BAR_IN)]),
    F(PEER, KX, 600, 'hold', [bar(BAR_IN)]),
  ],
}
