import { STROKE } from '../ink'
import { between, pick, rng, toPath } from '../random'

export function Scribble({ n, width = 2.4 }) {
  const r = rng(n + 101)
  const kind = pick(r, ['loops', 'loops', 'zigzag', 'spiral', 'wave', 'coil'])
  const pts = []
  if (kind === 'loops') {
    const loops = 1 + Math.floor(r() * 3)
    const span = 2 * Math.PI * loops + Math.PI
    const c = 30 / span
    const b = c * between(r, 1.5, 1.9)
    for (let i = 0; i <= 320; i++) {
      const t = -Math.PI / 2 + (span * i) / 320
      pts.push([-3 + c * (t + Math.PI / 2) - b * Math.sin(t) + b, 13.5 - b * Math.cos(t) * 0.9])
    }
  } else if (kind === 'zigzag') {
    const peaks = 2 + Math.floor(r() * 3)
    const amp = between(r, 3.5, 5.5)
    for (let i = 0; i <= peaks * 2; i++) pts.push([-2 + (28 * i) / (peaks * 2), 12 + (i % 2 ? -amp : amp) * 0.8])
  } else if (kind === 'spiral') {
    const turns = between(r, 1.8, 2.6)
    for (let i = 0; i <= 200; i++) {
      const th = (i / 200) * turns * Math.PI * 2
      const rad = 0.4 + th * 0.48
      pts.push([12 + rad * Math.cos(th), 12 + rad * Math.sin(th)])
    }
    const [lx, ly] = pts[pts.length - 1]
    pts.push([lx + 6, ly + 1.5], [27, ly + 2])
  } else if (kind === 'coil') {
    for (let i = 0; i <= 260; i++) {
      const t = (i / 260) * Math.PI * 6
      pts.push([-2 + (28 * i) / 260 + 2.2 * Math.sin(t), 12 + 3.2 * Math.cos(t)])
    }
  } else {
    const periods = between(r, 1, 2)
    const amp = between(r, 3, 5)
    for (let i = 0; i <= 120; i++) pts.push([-2 + (28 * i) / 120, 12 + amp * Math.sin((i / 120) * periods * Math.PI * 2)])
  }
  const tilt = between(r, -22, 22)
  return (
    <g transform={`rotate(${tilt.toFixed(1)} 12 12)`} filter="url(#ink-felt)">
      <path d={toPath(pts)} {...STROKE} strokeWidth={width} />
    </g>
  )
}
