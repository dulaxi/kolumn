import { LOOK_R } from '../poses'

// Shared scene helpers. Scene files share these (and a few props and poses
// from each other — see the imports at the top of each file); everything
// here is derived on the 2×2 logical grid, so poses.js stays verbatim.

// dip(p) — the SINK treatment for any pose: the body drops one logical pixel
// and the legs shorten under it (dip(BASE) is exactly the bible SINK).
// Assumes the bible pose layout: 28 rows with the legs on rows 24–25 and the
// feet on 26–27, so it drops rows 24–25 and pads two empty rows on top.
const EMPTY = '.'.repeat(24)
export const dip = (p) => [EMPTY, EMPTY, ...p.slice(0, 24), ...p.slice(26)]

// insetEyes(p) — Ruling 9: an eye that sits on the silhouette edge moves one
// logical pixel (2 fine columns) in toward the face, so a 2-px mauve column
// always separates it from the outside: an ink eye on the edge vanishes into
// the dark page and the head reads as notched. Same size; the other eye
// stays put. Facing-safe: mirror() reverses whole rows, so an edge eye is an
// edge eye either way.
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

// cols(art, n, side) — crop a prop to its `n` leftmost or rightmost columns,
// for a prop entering or leaving the canvas edge.
export const cols = (art, n, side) => art.map((r) => (side === 'left' ? r.slice(0, n) : r.slice(r.length - n)))
export const leftCols = (art, n) => cols(art, n, 'left')
export const rightCols = (art, n) => cols(art, n, 'right')
