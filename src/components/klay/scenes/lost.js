import { BASE, LOOK_L } from '../poses'
import { blink } from '../engine'
import { dip, LOOK_R_IN } from './helpers'

// lost — shown on not-found states (NotFoundState inline px 2, /404 px 3).
// "Looking around for something" on a page that doesn't exist. A calm search:
// a long still, a held glance over his shoulder (LOOK_L), back, then a quick
// false dart to the right (bible §7 fake-out), a beat of "no", and the real,
// held look right with a small dip as he peers. Partway through that look a
// honey "?" pops up beside his head and stays through the settle. Default
// facing, no arms.

// The real look dips and peers with LOOK_R_IN (front eye inset off the
// edge, Ruling 9): dip() and the inset live in ./helpers.
const PEER_R = dip(LOOK_R_IN)

// QUERY — the "?" that pops up when the search comes up empty. A prop, so it
// is drawn at true fine resolution in honey `h` (reads on cream and on the
// dark page), dot separated from the hook. It sits up and to the right of his
// head in the headroom the canvas grows for it, and never flips with facing.
export const QUERY = [
  '.hhh.',
  'h...h',
  '....h',
  '...h.',
  '..h..',
  '.....',
  '..h..',
]
const Q = [{ art: QUERY, x: 23, y: 0 }]

// Canvas grows 6 rows up and 5 columns right for the "?"; Klay stays
// bottom-anchored at x 0, so his motion is unchanged.
const W = 29
const H = 34

const F = (pose, ms, beat, layers) => ({ klay: { pose, x: 0 }, ms, beat, ...(layers && { layers }) })

export const look = {
  w: W,
  h: H,
  frames: [
    F(BASE, 1000, 'hold'),
    F(LOOK_L, 1000, 'hold'), // over his shoulder
    F(blink(LOOK_L), 140, 'blink'),
    F(LOOK_L, 500, 'hold'),
    F(BASE, 500, 'hold'),
    F(LOOK_R_IN, 200, 'act'), // fake-out: a quick dart right...
    F(BASE, 300, 'act'), // ...nothing
    F(PEER_R, 250, 'act'), // then the real look: dip and peer
    F(LOOK_R_IN, 500, 'hold'), // ...still nothing
    F(LOOK_R_IN, 700, 'hold', Q), // "?" — the search comes up empty
    F(blink(LOOK_R_IN), 140, 'blink', Q),
    F(LOOK_R_IN, 400, 'hold', Q),
    F(BASE, 600, 'hold', Q), // settles, still puzzled; "?" clears on the loop
  ],
}
