// Seeded randomness and path helpers, copied unchanged from the sandbox: a
// drawing's output for a given seed must never change.
export function rng(seed) {
  let a = (seed * 2654435761) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const pick = (r, list) => list[Math.floor(r() * list.length)]
export const between = (r, lo, hi) => lo + r() * (hi - lo)
export const toPath = (pts, close = false) =>
  pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join('') + (close ? 'Z' : '')
export const safeId = (id) => id.replace(/[^a-zA-Z0-9_-]/g, '')
