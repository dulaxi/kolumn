import { blink } from '../engine'
import { BASE } from '../poses'

// The resting Klay every placeholder (and the fallback) is built on: the
// bible BASE pose on a bare 24×28 canvas, feet on the bottom row.
const CANVAS = { w: 24, h: 28 }
const still = (ms, beat = 'hold', pose = BASE) => ({ klay: { pose, x: 0 }, ms, beat })

// idle — the fallback for unknown names. Long holds with two blinks, so a
// stale DB/config value still reads as a calm, alive Klay.
export const idle = {
  ...CANVAS,
  frames: [still(2600), still(140, 'blink', blink(BASE)), still(1800), still(140, 'blink', blink(BASE))],
}

// placeholder(name) — a stand-in for a live scene until its group lands:
// one `hold` frame of BASE on the 24×28 canvas, marked `placeholder: true`
// so rule tests skip it.
export function placeholder(name, extra = {}) {
  return { name, ...CANVAS, placeholder: true, ...extra, frames: [still(1000)] }
}
