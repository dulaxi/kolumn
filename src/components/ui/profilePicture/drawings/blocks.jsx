import { rng, toPath } from '../random'

// Blocks: one to four isometric cubes, stacked
const BLOCK_SETS = [
  [[0, 0, 0]],
  [[0, 0, 0], [0, 0, 1]],
  [[0, 0, 0], [1, 0, 0]],
  [[0, 0, 0], [1, 0, 0], [0, 0, 1]],
  [[0, 0, 0], [0, 1, 0], [1, 0, 0]],
  [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 1, 0]],
  [[0, 0, 0], [0, 0, 1], [0, 0, 2]],
]
export function Blocks({ n, colour, tinted }) {
  const r = rng(n + 5959)
  const set = BLOCK_SETS[n % BLOCK_SETS.length]
  const s = set.length > 2 ? 5.4 : 7
  const w = s * 0.866
  const h = s * 0.5
  const topTone = r() < 0.6 || tinted
  const cubes = [...set].sort((p, q) => p[0] + p[1] - (q[0] + q[1]) || p[2] - q[2]).map(([i, j, k]) => {
    const x = (i - j) * w
    const y = (i + j) * h - k * s
    return [x, y]
  })
  const xs = cubes.flatMap(([x]) => [x - w, x + w])
  const ys = cubes.flatMap(([, y]) => [y, y - 2 * h - s])
  const dx = 12 - (Math.min(...xs) + Math.max(...xs)) / 2
  const dy = 12 - (Math.min(...ys) + Math.max(...ys)) / 2
  const edge = { stroke: "var(--av-bg)", strokeWidth: 0.5, strokeLinejoin: "round" }
  // Offset the points themselves: the filter region is in these coordinates.
  return (
    <g filter="url(#ink-paper)">
      {cubes.map(([cx0, cy0]) => [cx0 + dx, cy0 + dy]).map(([x, y], i) => (
        <g key={i}>
          <path d={toPath([[x, y], [x - w, y - h], [x - w, y - h - s], [x, y - s]], true)} fill="currentColor" {...edge} />
          <path d={toPath([[x, y], [x + w, y - h], [x + w, y - h - s], [x, y - s]], true)} fill="currentColor" opacity="0.6" {...edge} />
          <path d={toPath([[x, y - s], [x - w, y - h - s], [x, y - 2 * h - s], [x + w, y - h - s]], true)} fill={topTone ? colour.tone : 'var(--surface-card)'} {...edge} />
        </g>
      ))}
    </g>
  )
}
