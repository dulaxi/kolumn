import { BASE, SINK } from '../poses'

// loader — shown while a board or route loads (BoardView px 2,
// RouteLoadingShell px 3). The loader is the event, so it loops continuously,
// but it stays patient: a slow, even foot tap with the body settling on each
// beat. No arms — the tap is all foot and body.

// TAP_UP — BASE with his front (right, near-side) foot raised one logical
// pixel: its bottom 2×2 row is cleared, the back foot stays planted. Derived
// on the 2×2 grid; poses.js stays verbatim.
const TAP_UP = BASE.map((row, y) =>
  y >= BASE.length - 2 ? row.slice(0, 16) + '....' + row.slice(20) : row
)

const F = (pose, ms, beat) => ({ klay: { pose, x: 0 }, ms, beat })

// One tap = wait, lift, drop-and-settle. Two identical taps per loop keep the
// rhythm metronomic (0.9 s period) while meeting the 1–2 s loader band.
// Slowest frame 200 ms (5 fps); no blink — a blink every 1.8 s reads twitchy.
const beat = [
  F(BASE, 450, 'hold'),
  F(TAP_UP, 250, 'act'),
  F(SINK, 200, 'act'),
]

export const tap = { w: 24, h: 28, frames: [...beat, ...beat] }

export { TAP_UP }
