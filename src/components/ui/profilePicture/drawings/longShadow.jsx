import { rng, pick, between, toPath } from '../random'
import { isSand } from '../colours'

// Long shadow: a flat shape casting a long diagonal shadow
function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lower = []
  for (const q of p) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop(); lower.push(q) }
  const upper = []
  for (const q of [...p].reverse()) { while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop(); upper.push(q) }
  return lower.slice(0, -1).concat(upper.slice(0, -1))
}
export function LongShadow({ n, colour }) {
  const r = rng(n + 9191)
  const kind = pick(r, ['circle', 'square', 'tri', 'pill', 'diamond'])
  const s = between(r, 3.8, 5)
  const cx = 12 - between(r, 1.5, 3.5)
  const cy = 12 - between(r, 1.5, 3.5)
  let pts
  if (kind === 'circle') pts = Array.from({ length: 36 }, (_, i) => [cx + s * Math.cos((i / 36) * 6.283), cy + s * Math.sin((i / 36) * 6.283)])
  else if (kind === 'square') pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [cx + x * s * 0.85, cy + y * s * 0.85])
  else if (kind === 'diamond') pts = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([x, y]) => [cx + x * s * 1.15, cy + y * s * 1.15])
  else if (kind === 'tri') pts = [[0, -1.1], [1, 0.75], [-1, 0.75]].map(([x, y]) => [cx + x * s, cy + y * s])
  else {
    pts = []
    for (let i = 0; i <= 18; i++) { const t = -Math.PI / 2 + (i / 18) * Math.PI; pts.push([cx + s * 0.6 + s * 0.6 * Math.cos(t), cy + s * 0.6 * Math.sin(t)]) }
    for (let i = 0; i <= 18; i++) { const t = Math.PI / 2 + (i / 18) * Math.PI; pts.push([cx - s * 0.6 + s * 0.6 * Math.cos(t), cy + s * 0.6 * Math.sin(t)]) }
  }
  const a = (pick(r, [45, 45, 35, 55]) * Math.PI) / 180
  const v = [16 * Math.cos(a), 16 * Math.sin(a)]
  const shadow = hull([...pts, ...pts.map(([x, y]) => [x + v[0], y + v[1]])])
  return (
    <g filter="url(#ink-paper)">
      <path d={toPath(shadow, true)} fill={colour.tone} opacity={isSand(colour) ? 0.5 : 0.8} />
      <path d={toPath(pts, true)} fill="currentColor" />
    </g>
  )
}
