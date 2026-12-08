import { BASE } from '../poses'
import { blink, droop } from '../engine'
import { dip } from './helpers'
import { MORNING_CANVAS, KX, F, LEAN, PEER, CHECK, grid, line } from './dashMorning'

// dashEvening — the Dashboard greeting's evening slot (one picked per visit
// by pickKlay). Same perch and canvas as morning and afternoon: 56×28 at
// px 2, Klay at x 32 on the right edge looking back left at the content,
// every frame `facing: 'left'`, every prop on his left drawn as-is. No
// headroom — the slot has exactly 16px to the greeting. No arms: every
// "hand" action is a lean or a bump.
//
// Evening winds the day down: each loop runs a touch longer than the
// afternoon's (about 7.6–7.7 s against 6.8–7.3 s), and each scene settles
// into a held droop() — tired, content eyes.

const { h: H } = MORNING_CANVAS
// TIRED — half-lidded, the evening settle (droop is for tired, bible §4).
const TIRED = droop(BASE)

// ---- checklist -------------------------------------------------------------
// Ticking off the day. A small cream checklist on a clipboard stands beside
// him: three empty boxes, a text line each. He leans into it and the first
// box gets a lime check; again, the second. The third time nothing happens
// (fake-out, bible §7) — he steps back, peers, gives a small dip, and the
// last one ticks. Then he settles, tired-eyed.

// The sheet: cream face, mist edge, a charcoal clip on top, three charcoal
// boxes with a text line beside each.
const LIST_W = 19
const LIST_H = 20
const TICKBOX_X = 3 // tick box left, sheet coords
const TICKBOX_Y = [4, 9, 14] // tick box tops, sheet coords
const TEXT = [8, 6, 7]
const SHEET = grid(LIST_W, LIST_H, (put) => {
  for (let y = 1; y < LIST_H; y++)
    for (let x = 0; x < LIST_W; x++)
      put(x, y, y === 1 || y === LIST_H - 1 || x === 0 || x === LIST_W - 1 ? 'S' : 'C')
  for (let x = 7; x <= 11; x++) { put(x, 0, 'K'); put(x, 1, 'K') } // clip
  TICKBOX_Y.forEach((by, i) => {
    for (let y = by; y < by + 4; y++)
      for (let x = TICKBOX_X; x < TICKBOX_X + 4; x++)
        put(x, y, y === by || y === by + 3 || x === TICKBOX_X || x === TICKBOX_X + 3 ? 'K' : 'C')
    for (let x = 9; x < 9 + TEXT[i]; x++) put(x, by + 1, 'K')
  })
})
// One column of air before him; a one-column lean puts it flush on his front.
const LIST_X = KX - 1 - LIST_W // 12
const LIST_Y = H - LIST_H // 8
const LIST = { art: SHEET, x: LIST_X, y: LIST_Y }
// TICK — the morning CHECK with an olive underside: lime alone washes out on
// the cream sheet at px 2; the olive edge carries it.
const TICK = [...CHECK, '.'.repeat(CHECK[0].length)].map((r, y, rows) =>
  [...r].map((c, x) => (c === '.' && rows[y - 1]?.[x] === 'l' ? 'o' : c)).join('')
)
// tick(i) — the check over box i, overflowing it like a pen stroke.
const tick = (i) => ({ art: TICK, x: LIST_X + TICKBOX_X - 1, y: LIST_Y + TICKBOX_Y[i] - 1 })
const ticked = (n) => [LIST, ...[0, 1, 2].slice(0, n).map(tick)]

export const checklist = {
  ...MORNING_CANVAS,
  frames: [
    F(BASE, KX, 1400, 'hold', ticked(0)),
    F(blink(BASE), KX, 140, 'blink', ticked(0)),
    F(PEER, KX, 800, 'hold', ticked(0)), // reads the list
    F(LEAN, KX - 1, 200, 'act', ticked(1)), // leans in: one
    F(BASE, KX, 700, 'hold', ticked(1)),
    F(LEAN, KX - 1, 200, 'act', ticked(2)), // two
    F(BASE, KX, 600, 'hold', ticked(2)),
    F(LEAN, KX - 1, 200, 'act', ticked(2)), // three... nothing
    F(BASE, KX, 700, 'hold', ticked(2)), // hm.
    F(PEER, KX, 600, 'hold', ticked(2)),
    F(dip(BASE), KX, 200, 'act', ticked(3)), // a small dip: three
    F(TIRED, KX, 1300, 'hold', ticked(3)), // done for the day
    F(blink(BASE), KX, 140, 'blink', ticked(3)),
    F(TIRED, KX, 500, 'hold', ticked(3)),
  ],
}

// ---- box-lid ---------------------------------------------------------------
// Closing the box on the day. An open sand box with two cards peeking out;
// its lid stands up on his side, hinged at the box's near corner. He leans
// into the lid — it wobbles and springs back up (fake-out). He peers, winds
// up with a dip, and bumps it: the lid swings over and flops shut with a
// thump. A small lime check, and a tired, satisfied hold.

// The box: sand with a mist band, a honey label and a charcoal edge; it
// stands on the floor with two columns of air before him.
const LID_BOX = [
  'KKKKKKKKKKKKKKKK',
  'KssssssssssssssK',
  'KssssssssssssssK',
  'KSSSSSSSSSSSSSSK',
  'KssssssssssssssK',
  'KssssssssssssssK',
  'KsssssssssshhhsK',
  'KsssssssssshhhsK',
  'KssssssssssssssK',
  'KKKKKKKKKKKKKKKK',
]
const BOX_W = LID_BOX[0].length
const BOX_X = KX - 2 - BOX_W // 14: two columns of air; a two-column lean puts the lid flush
const BOX_Y = H - LID_BOX.length // 18: the rim
const BOX = { art: LID_BOX, x: BOX_X, y: BOX_Y }
// The day's cards poking up out of the open box: cream, mist edge, a label.
// No text dash — a lone charcoal dot on a card this small reads as an eye.
const PEEK = {
  art: [
    'SSSSS.SSSSS',
    'SlllS.ShhhS',
    'SCCCS.SCCCS',
    'SCCCS.SCCCS',
  ],
  x: BOX_X + 1,
  y: BOX_Y - 4,
}
// lid(tip) — a copper board two pixels thick with a charcoal outline,
// hinged on the rim at the box's near corner. Its tip stays on a fixed
// radius (~13) from the hinge in every position (bible §9). The second
// core pixel sits behind the line (left when steep, up when shallow), so
// standing it lines up with the box's near edge and shut it sits on the rim.
const HINGE = [BOX_X + BOX_W - 2, BOX_Y - 1] // (28, 17)
const LID_ORIGIN = [BOX_X - 1, BOX_Y - 16] // layer origin covering every lid position
const lid = ([tx, ty]) => {
  const [ox, oy] = LID_ORIGIN
  const w = HINGE[0] - ox + 2
  const h = HINGE[1] - oy + 2
  const steep = Math.abs(ty - HINGE[1]) >= Math.abs(tx - HINGE[0])
  const core = new Set()
  line((x, y) => {
    core.add(`${x},${y}`)
    core.add(steep ? `${x - 1},${y}` : `${x},${y - 1}`)
  }, HINGE[0] - ox, HINGE[1] - oy, tx - ox, ty - oy)
  const art = grid(w, h, (put) => {
    for (const p of core) {
      const [x, y] = p.split(',').map(Number)
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
        if (!core.has(`${x + dx},${y + dy}`)) put(x + dx, y + dy, 'K')
    }
    for (const p of core) {
      const [x, y] = p.split(',').map(Number)
      put(x, y, 'c')
    }
  })
  return { art, x: ox, y: oy }
}
const [HX, HY] = HINGE
const LID_UP = lid([HX, HY - 13])
const LID_TILT = lid([HX - 4, HY - 12]) // the wobble
const LID_HALF = lid([HX - 9, HY - 9]) // swinging over
const LID_SHUT = lid([HX - 13, HY]) // flat on the rim
// THUMP — mist puffs off both ends of the lid as it lands.
const THUMP = { art: ['SS..............SS', '..S............S..'], x: BOX_X - 2, y: BOX_Y - 5 }
const DONE = { art: CHECK, x: BOX_X + 4, y: BOX_Y - 9 }

const open = (l) => [BOX, PEEK, l]

export const boxLid = {
  ...MORNING_CANVAS,
  frames: [
    F(BASE, KX, 1400, 'hold', open(LID_UP)),
    F(blink(BASE), KX, 140, 'blink', open(LID_UP)),
    F(PEER, KX, 800, 'hold', open(LID_UP)), // eyes the lid
    F(LEAN, KX - 2, 200, 'act', open(LID_TILT)), // leans in: it wobbles...
    F(BASE, KX, 200, 'act', open(LID_UP)), // ...and springs back up
    F(BASE, KX, 800, 'hold', open(LID_UP)),
    F(PEER, KX, 600, 'hold', open(LID_UP)), // hm.
    F(dip(BASE), KX, 200, 'act', open(LID_UP)), // wind up
    F(LEAN, KX - 2, 200, 'act', open(LID_HALF)), // bump: it swings over
    F(LEAN, KX - 2, 200, 'act', [BOX, LID_SHUT, THUMP]), // and flops shut
    F(BASE, KX, 900, 'hold', [BOX, LID_SHUT]),
    F(TIRED, KX, 1300, 'hold', [BOX, LID_SHUT, DONE]), // done
    F(blink(BASE), KX, 140, 'blink', [BOX, LID_SHUT, DONE]),
    F(TIRED, KX, 500, 'hold', [BOX, LID_SHUT, DONE]),
  ],
}

// ---- last-move -------------------------------------------------------------
// The day's last move. A "Done" column stands on his left — lime header,
// two finished cards — and the last card of the day waits on the lane beside
// him. He leans into it and it doesn't go (fake-out). A second, gentle lean
// and it glides over, slowing, into the empty slot at the bottom of Done;
// its honey label turns lime. He sinks into a tired, content hold.

// A card: cream face, mist edge, a label (honey in progress, lime done) and
// a charcoal text dash.
const card = (c) => ['SSSSSSSSSS', `S${c}${c}CCCCCCS`, 'SCKKKKKCCS', 'SCCCCCCCCS', 'SSSSSSSSSS']
const CARD_W = 10
// The Done column: mist edge, lime header over an olive underside, cream body.
const COL_X = 4
const COL_W = 14
const COL_Y = 5
const DONE_COL = {
  art: [
    'S'.repeat(COL_W),
    `S${'l'.repeat(COL_W - 2)}S`,
    `S${'l'.repeat(COL_W - 2)}S`,
    `S${'o'.repeat(COL_W - 2)}S`,
    ...Array.from({ length: H - COL_Y - 5 }, () => `S${'C'.repeat(COL_W - 2)}S`),
    'S'.repeat(COL_W),
  ],
  x: COL_X,
  y: COL_Y,
}
const SLOT_X = COL_X + 2 // 6
const SLOTS = [10, 16, 22] // card tops; the last slot rides the floor
const DONE_CARDS = SLOTS.slice(0, 2).map((y) => ({ art: card('l'), x: SLOT_X, y }))
// The lane from the column to him; the last card rides it on the floor.
const LANE_X = COL_X + COL_W
const MOVE_HOME = KX - 1 - CARD_W // 21: one column of air before him
const MOVE_LANE = { art: ['S'.repeat(MOVE_HOME + CARD_W - LANE_X)], x: LANE_X, y: H - 1 }
const last = (x, c = 'h') => [DONE_COL, MOVE_LANE, ...DONE_CARDS, { art: card(c), x, y: SLOTS[2] }]

export const lastMove = {
  ...MORNING_CANVAS,
  frames: [
    F(BASE, KX, 1300, 'hold', last(MOVE_HOME)),
    F(blink(BASE), KX, 140, 'blink', last(MOVE_HOME)),
    F(PEER, KX, 800, 'hold', last(MOVE_HOME)), // the last one
    F(LEAN, KX - 1, 200, 'act', last(MOVE_HOME)), // a lean... it stays
    F(BASE, KX, 700, 'hold', last(MOVE_HOME)),
    F(PEER, KX, 500, 'hold', last(MOVE_HOME)),
    F(LEAN, KX - 1, 200, 'act', last(MOVE_HOME)), // a gentle lean
    F(BASE, KX, 500, 'hold', last(15)), // it glides...
    F(PEER, KX, 500, 'hold', last(10)), // ...slowing...
    F(PEER, KX, 600, 'hold', last(SLOT_X, 'l')), // ...into Done
    F(dip(TIRED), KX, 1400, 'hold', last(SLOT_X, 'l')), // he sinks, content
    F(blink(dip(BASE)), KX, 140, 'blink', last(SLOT_X, 'l')),
    F(dip(TIRED), KX, 700, 'hold', last(SLOT_X, 'l')),
  ],
}
