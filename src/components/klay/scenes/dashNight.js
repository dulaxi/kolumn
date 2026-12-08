import { BASE, SLEEP_EX, SLEEP_IN, SLEEP_IN_Z, SLEEP_EX_Z } from '../poses'
import { blink, droop, shut } from '../engine'
import { dip, insetEyes } from './helpers'
import { MORNING_CANVAS, KX, F, LEAN, PEER, grid, line } from './dashMorning'

// dashNight — the Dashboard greeting's night slot (one picked per visit by
// pickKlay), the last dashboard group. Same perch and canvas as morning,
// afternoon and evening: 56×28 at px 2, Klay at x 32 on the right edge
// looking back left at the content, every frame `facing: 'left'`, every prop
// on his left drawn as-is. No headroom — moon, lamp glow, stars and Z all
// live inside the 28 rows. No arms: every "hand" action is a lean or a dip.
//
// Night is the stillest slot: long holds, droop() for the late hour, and in
// moonsleep the bible's own sleep cycle under shut() lids.

const { h: H } = MORNING_CANVAS
// TIRED — half-lidded, late (droop is for tired, bible §4).
const TIRED = droop(BASE)

// ---- lamplight -------------------------------------------------------------
// Working by lamplight. A small desk lamp stands on his left — charcoal
// base, stem and arm, a honey shade — its light falling on a card between
// them. He leans in and a line of text appears on the card; again, another.
// Late: his eyes droop, he nods off (dips)... and jerks back awake. He peers,
// blinks, and settles back to the work, half-lidded.

// The card: cream face, mist edge, a honey label lit by the lamp; text lines
// appear as he works (n of 3).
const CARD_W = 14
const CARD_H = 11
const CARD_X = KX - 1 - CARD_W // 17: one column of air; a one-column lean is flush
const CARD_Y = H - CARD_H
const TEXT = [9, 7, 10]
const card = (n) => ({
  art: grid(CARD_W, CARD_H, (put) => {
    for (let y = 0; y < CARD_H; y++)
      for (let x = 0; x < CARD_W; x++)
        put(x, y, y === 0 || y === CARD_H - 1 || x === 0 || x === CARD_W - 1 ? 'S' : 'C')
    for (let x = 2; x < 6; x++) put(x, 2, 'h') // label
    TEXT.slice(0, n).forEach((len, i) => { for (let x = 2; x < 2 + len; x++) put(x, 4 + 2 * i, 'K') })
  }),
  x: CARD_X,
  y: CARD_Y,
})

// The lamp: a weighted charcoal base, a stem, an arm angled over the card
// and a honey shade opening down toward it, a cream bulb lip under the
// shade. Its light: honey rays fanning from the shade's rim to the card.
const SHADE = [
  '..KKKK...',
  '.KhhhhK..',
  '.KhhhhhK.',
  'KhhhhhhhK',
  '.hhCCChh.',
]
const LAMP_W = 20
const SHADE_X = 11
const LAMP = grid(LAMP_W, H, (put) => {
  for (let x = 1; x <= 9; x++) put(x, H - 1, 'K') // base
  for (let x = 2; x <= 8; x++) put(x, H - 2, 'K')
  line(put, 5, H - 3, 5, 13, 'K') // stem
  line(put, 5, 12, 10, 7, 'K') // arm, meeting the shade's rim
  SHADE.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') put(SHADE_X + x, 4 + y, c) }))
})
const LAMP_AT = { art: LAMP, x: 0, y: 0 }
// LIGHT — dotted honey rays fanning from the shade's rim to the card's top
// corners: the lamp is on.
const LIGHT = grid(CARD_X + CARD_W, CARD_Y, (put) => {
  const ray = (x0, x1) => {
    let i = 0
    line((x, y) => { if (i++ % 2 === 1) put(x, y, 'h') }, x0, 9, x1, CARD_Y - 2)
  }
  ray(SHADE_X + 1, CARD_X + 1)
  ray(SHADE_X + 7, CARD_X + CARD_W - 4)
})
const LIGHT_AT = { art: LIGHT, x: 0, y: 0 }
const lamp = (n) => [LAMP_AT, LIGHT_AT, card(n)]

export const lamplight = {
  ...MORNING_CANVAS,
  frames: [
    F(BASE, KX, 1400, 'hold', lamp(1)),
    F(blink(BASE), KX, 140, 'blink', lamp(1)),
    F(PEER, KX, 800, 'hold', lamp(1)), // reads it over
    F(LEAN, KX - 1, 200, 'act', lamp(2)), // leans in: a line
    F(BASE, KX, 700, 'hold', lamp(2)),
    F(LEAN, KX - 1, 200, 'act', lamp(3)), // another
    F(TIRED, KX, 900, 'hold', lamp(3)), // late...
    F(dip(TIRED), KX, 700, 'hold', lamp(3)), // ...nodding off
    F(BASE, KX, 200, 'act', lamp(3)), // jerks awake
    F(PEER, KX, 700, 'hold', lamp(3)),
    F(blink(BASE), KX, 140, 'blink', lamp(3)),
    F(TIRED, KX, 1200, 'hold', lamp(3)), // back to it, half-lidded
  ],
}

// ---- night-focus -----------------------------------------------------------
// Locked in. A small monitor on his left, its cream screen the only light,
// a honey cursor blinking after the last line. He stares — a long, still
// focus while the cursor ticks; one slow blink. A flicker of an idea (a
// single honey dot beside his head) comes to nothing (fake-out). He leans
// closer; the spark lands, he nods (a dip), and a new line types out.

const MON_W = 20
const MON_H = 13
const MON_X = KX - 2 - MON_W // 10
const MON_Y = H - MON_H - 4 // stand below
const LINES = [[2, 10], [2, 7], [4, 9]] // [indent, length] per text row
const monitor = (n, cursor) =>
  grid(MON_W, MON_H + 4, (put) => {
    for (let y = 0; y < MON_H; y++)
      for (let x = 0; x < MON_W; x++)
        put(x, y, y === 0 || y === MON_H - 1 || x === 0 || x === MON_W - 1 ? 'K' : 'C')
    let cx = 3, cy = 3
    LINES.slice(0, n).forEach(([ind, len], i) => {
      const y = 3 + i * 2
      for (let x = 1 + ind; x < 1 + ind + len; x++) put(x, y, 'K')
      cx = 1 + ind + len + 1
      cy = y
    })
    if (cursor) { put(cx, cy, 'h'); put(cx, cy - 1, 'h') }
    for (let y = MON_H; y < MON_H + 3; y++) { put(9, y, 'K'); put(10, y, 'K') } // neck
    for (let x = 5; x <= 14; x++) put(x, MON_H + 3, 'K') // foot
  })
const screen = (n, cursor) => ({ art: monitor(n, cursor), x: MON_X, y: MON_Y })
// SPARK — the idea, honey, beside his head on the screen side.
const SPARK = { art: ['..h..', '..h..', 'hh.hh', '..h..', '..h..'], x: KX - 6, y: 6 }
const FLICKER = { art: ['h'], x: KX - 4, y: 8 }

export const nightFocus = {
  ...MORNING_CANVAS,
  frames: [
    F(PEER, KX, 1300, 'hold', [screen(2, true)]),
    F(PEER, KX, 600, 'hold', [screen(2, false)]),
    F(PEER, KX, 600, 'hold', [screen(2, true)]),
    F(blink(PEER), KX, 160, 'blink', [screen(2, true)]), // one slow blink
    F(PEER, KX, 600, 'hold', [screen(2, false)]),
    F(PEER, KX, 600, 'hold', [screen(2, true), FLICKER]), // a flicker...
    F(PEER, KX, 600, 'hold', [screen(2, false)]), // ...gone
    F(PEER, KX - 1, 200, 'act', [screen(2, true)]), // leans closer, still peering
    F(PEER, KX - 1, 700, 'hold', [screen(2, true), SPARK]), // there it is
    F(dip(PEER), KX, 200, 'act', [screen(2, true), SPARK]), // a nod
    F(PEER, KX, 700, 'hold', [screen(3, true)]), // and it types out
    F(BASE, KX, 600, 'hold', [screen(3, false)]),
    F(blink(BASE), KX, 140, 'blink', [screen(3, true)]),
    F(BASE, KX, 600, 'hold', [screen(3, false)]),
  ],
}

// ---- moonsleep -------------------------------------------------------------
// The quiet hours. A cream crescent moon hangs in the upper left over a few
// mist stars; Klay sleeps under it — the bible's own sleep cycle (SLEEP_EX →
// SLEEP_IN → SLEEP_IN_Z → SLEEP_EX_Z, 900 ms each) under shut() lids, the
// honey Z drawn into the pose (bible §5: it travels with him and never flips). Once
// a loop a star twinkles; he stirs, half-opens his eyes at the moon, blinks
// and goes back under.

// ZZZ — shut() widens the eyes outward, which puts the front eye on the
// silhouette edge; insetEyes moves it one logical pixel in (Ruling 9).
// The Z in SLEEP_IN_Z / SLEEP_EX_Z is drawn into the pose in the bible's
// white FX `w`, which vanishes on the cream light page (#EDEFE2 on #FAF8F6).
// honeyZ recolours it honey `h` (owner, 2026-12-08) — only on the Z's own
// rows: the top 8 (Z_ROWS), and never a row with body pixels in it, so Klay
// is untouched; poses.js stays verbatim.
const Z_ROWS = 8
export const honeyZ = (p) => p.map((r, y) => (y >= Z_ROWS || /[mMk]/.test(r) ? r : r.replace(/w/g, 'h')))
const zzz = (p) => honeyZ(insetEyes(shut(p)))
const ASLEEP = [SLEEP_EX, SLEEP_IN, SLEEP_IN_Z, SLEEP_EX_Z].map(zzz)
// Stirring: half-open (droop, the sleepy look) and the eyeless blink.
const STIR = insetEyes(droop(SLEEP_EX))

// The moon: a crescent opening up and to the right — a disc with a smaller
// one bitten out of it. Cream fill; its lit outer rim is honey (the moon's
// glow, reads on the cream page) and the inner, bitten curve is a mist edge.
const MOON_SIZE = 12
const inDisc = (x, y) => (x - 5.5) ** 2 + (y - 5.5) ** 2 <= 30
const inBite = (x, y) => (x - 9) ** 2 + (y - 3) ** 2 <= 20
const inMoon = (x, y) => inDisc(x, y) && !inBite(x, y)
const MOON = grid(MOON_SIZE, MOON_SIZE, (put) => {
  for (let y = 0; y < MOON_SIZE; y++)
    for (let x = 0; x < MOON_SIZE; x++) {
      if (!inMoon(x, y)) continue
      const out = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => !inMoon(x + dx, y + dy))
      const rim = out.some(([dx, dy]) => !inDisc(x + dx, y + dy))
      put(x, y, rim ? 'h' : out.length ? 'S' : 'C')
    }
}).slice(1, 11)
const MOON_AT = { art: MOON, x: 3, y: 2 }
// Stars: single mist pixels; one at a time twinkles into a small cross with
// a honey heart.
const STAR = ['S']
const TWINKLE = ['.S.', 'ShS', '.S.']
const STARS = [[19, 3], [25, 10], [14, 16], [8, 21]]
const sky = (twinkle) => [
  MOON_AT,
  ...STARS.map(([x, y], i) => (i === twinkle ? { art: TWINKLE, x: x - 1, y: y - 1 } : { art: STAR, x, y })),
]

const cycle = (tw = [-1, -1, -1, -1]) => ASLEEP.map((p, i) => F(p, KX, 900, 'hold', sky(tw[i])))

export const moonsleep = {
  ...MORNING_CANVAS,
  frames: [
    ...cycle([-1, 0, -1, 3]),
    F(STIR, KX, 600, 'hold', sky(1)), // a star twinkles; he half-wakes
    F(blink(SLEEP_EX), KX, 140, 'blink', sky(1)), // a sleepy blink...
    ...cycle([-1, -1, 2, -1]), // ...and back under
  ],
}
