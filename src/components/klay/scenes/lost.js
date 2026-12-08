import { BASE, LOOK_L, LOOK_R } from '../poses'
import { blink } from '../engine'

// lost — shown on not-found states (NotFoundState inline px 2, /404 px 3).
// "Looking around for something" on a page that doesn't exist. A calm search:
// a long still, a held glance over his shoulder (LOOK_L), back, then a quick
// false dart to the right (bible §7 fake-out), a beat of "no", and the real,
// held look right with a small dip as he peers. Partway through that look a
// honey "?" pops up beside his head and stays through the settle. Default
// facing, no arms.

// dip(p) — the SINK treatment for any pose: body drops one logical pixel and
// the legs shorten under it (dip(BASE) is exactly the bible SINK). Lets him
// peer with LOOK_R eyes (inset off the edge, see insetEyes). Derived on the 2×2 grid; poses.js stays verbatim.
const EMPTY = '.'.repeat(24)
export const dip = (p) => [EMPTY, EMPTY, ...p.slice(0, 24), ...p.slice(26)]

// insetEyes(p) — an eye that sits on the silhouette edge moves one logical
// pixel (2 fine columns) in toward the face, so a 2-px mauve column always
// separates it from the outside: an ink eye on the edge vanishes into the
// dark page and the head reads as notched. Same size, 2×2 grid; the other
// eye stays put. Facing-safe: mirror() reverses whole rows, so an edge eye is
// an edge eye either way. Derived; poses.js stays verbatim.
export const insetEyes = (p) =>
  p.map((row) => {
    const g = [...row]
    const solid = (i) => i >= 0 && i < g.length && 'mMk'.includes(g[i])
    let x = 0
    while (x < g.length) {
      if (g[x] !== 'k') { x++; continue }
      let e = x
      while (e < g.length && g[e] === 'k') e++
      const step = !solid(e) ? -2 : !solid(x - 1) ? 2 : 0
      if (step) {
        for (let i = x; i < e; i++) g[i] = 'm'
        for (let i = x + step; i < e + step; i++) g[i] = 'k'
      }
      x = e + Math.max(step, 0) // skip a run just moved right
    }
    return g.join('')
  })

// LOOK_R_IN — the bible LOOK_R with its front eye inset off the edge.
export const LOOK_R_IN = insetEyes(LOOK_R)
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
