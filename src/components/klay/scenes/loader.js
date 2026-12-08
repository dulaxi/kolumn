import { BASE, SINK } from '../poses'

// loader — shown while a board or route loads (BoardView px 2,
// RouteLoadingShell px 3). The loader is the event, so it loops continuously,
// but it stays patient: a slow, even foot tap with the body settling on each
// beat. No arms — the tap is all foot and body.

// TAP_UP — BASE with his front (right, near-side) foot raised one logical
// pixel: the bottom 2×2 row of the rightmost foot is cleared, the back foot
// stays planted. Derived on the 2×2 grid; poses.js stays verbatim.
const sole = BASE.at(-1)
const FRONT_FOOT_END = sole.search(/\.*$/) // one past the front foot's last column
const FRONT_FOOT_START = sole.lastIndexOf('.', FRONT_FOOT_END - 1) + 1
const TAP_UP = BASE.map((row, y) =>
  y >= BASE.length - 2
    ? row.slice(0, FRONT_FOOT_START) + '.'.repeat(FRONT_FOOT_END - FRONT_FOOT_START) + row.slice(FRONT_FOOT_END)
    : row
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
