import { BASE, LOOK_L, LOOK_R } from '../poses'
import { blink } from '../engine'

// lost — shown on not-found states (NotFoundState inline px 2, /404 px 3).
// "Looking around for something" on a page that doesn't exist. A calm search:
// a long still, a held glance over his shoulder (LOOK_L), back, then a quick
// false dart to the right (bible §7 fake-out), a beat of "no", and the real,
// held look right with a small dip as he peers. Default facing, no arms.

// dip(p) — the SINK treatment for any pose: body drops one logical pixel and
// the legs shorten under it (dip(BASE) is exactly the bible SINK). Lets him
// peer with LOOK_R eyes. Derived on the 2×2 grid; poses.js stays verbatim.
const EMPTY = '.'.repeat(24)
export const dip = (p) => [EMPTY, EMPTY, ...p.slice(0, 24), ...p.slice(26)]

const PEER_R = dip(LOOK_R)

const F = (pose, ms, beat) => ({ klay: { pose, x: 0 }, ms, beat })

export const look = {
  w: 24,
  h: 28,
  frames: [
    F(BASE, 1000, 'hold'),
    F(LOOK_L, 1000, 'hold'), // over his shoulder
    F(blink(LOOK_L), 140, 'blink'),
    F(LOOK_L, 500, 'hold'),
    F(BASE, 500, 'hold'),
    F(LOOK_R, 200, 'act'), // fake-out: a quick dart right...
    F(BASE, 300, 'act'), // ...nothing
    F(PEER_R, 250, 'act'), // then the real look: dip and peer
    F(LOOK_R, 1200, 'hold'),
    F(blink(LOOK_R), 140, 'blink'),
    F(LOOK_R, 400, 'hold'),
    F(BASE, 600, 'hold'),
  ],
}
