import { rng, between, toPath } from '../random'

// Honeycomb: a cluster of hex cells, a few filled
export function Honeycomb({ n, colour }) {
  const r = rng(n + 8181)
  const R = 2.5
  const w = Math.sqrt(3) * R
  const cx = 12 + between(r, -2, 2)
  const cy = 12 + between(r, -2, 2)
  const reach = between(r, 5, 7.5)
  const cells = []
  for (let row = -4; row <= 4; row++) {
    for (let col = -4; col <= 4; col++) {
      const x = 12 + (col + (Math.abs(row) % 2 ? 0.5 : 0)) * w
      const y = 12 + row * 1.5 * R
      if (Math.hypot(x - cx, y - cy) > reach) continue
      const roll = r()
      const pts = Array.from({ length: 6 }, (_, k) => {
        const th = ((30 + 60 * k) * Math.PI) / 180
        return [x + (R - 0.25) * Math.cos(th), y + (R - 0.25) * Math.sin(th)]
      })
      cells.push([toPath(pts, true), roll < 0.25 ? colour.tone : roll < 0.38 ? 'currentColor' : 'none'])
    }
  }
  return (
    <g filter="url(#ink-felt)">
      {cells.map(([d, fill], i) => <path key={i} d={d} fill={fill} stroke="currentColor" strokeWidth="0.75" strokeLinejoin="round" />)}
    </g>
  )
}
