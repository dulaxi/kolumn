import { blink } from '../engine'
import { BASE } from '../poses'

// idle — the fallback for unknown names: the bible BASE pose on a bare
// 24×28 canvas, feet on the bottom row. Long holds with two blinks, so a
// stale DB/config value still reads as a calm, alive Klay.
const still = (ms, beat = 'hold', pose = BASE) => ({ klay: { pose, x: 0 }, ms, beat })

export const idle = {
  w: 24,
  h: 28,
  frames: [still(2600), still(140, 'blink', blink(BASE)), still(1800), still(140, 'blink', blink(BASE))],
}
