import { rng, between, toPath } from '../random'

// Cairn: three or four stones, balanced
function stonePath(cx, cy, rx, ry, r) {
  const p = [r() * 6.28, r() * 6.28]
  const a = [between(r, 0.04, 0.1), between(r, 0.02, 0.06)]
  const pts = []
  for (let i = 0; i < 60; i++) {
    const th = (i / 60) * Math.PI * 2
    const k = 1 + a[0] * Math.cos(2 * th + p[0]) + a[1] * Math.cos(3 * th + p[1])
    pts.push([cx + rx * k * Math.cos(th), cy + ry * k * Math.sin(th)])
  }
  return toPath(pts, true)
}
export function Cairn({ n, colour }) {
  const r = rng(n + 4545)
  const count = 3 + Math.floor(r() * 2)
  const toneFirst = r() < 0.5
  let y = 20.6
  let w = between(r, 6, 7.2)
  const stones = []
  for (let i = 0; i < count; i++) {
    const h = between(r, 2.3, 3) * (count === 4 ? 0.8 : 1)
    stones.push(stonePath(12 + between(r, -1.2, 1.2), y - h, w, h, r))
    y -= 2 * h - 0.2
    w *= between(r, 0.68, 0.84)
  }
  return (
    <g filter="url(#ink-felt)">
      {stones.map((d, i) => <path key={i} d={d} fill={(i % 2 === 0) === toneFirst ? colour.tone : 'currentColor'} stroke="var(--av-bg)" strokeWidth="0.6" />)}
    </g>
  )
}
