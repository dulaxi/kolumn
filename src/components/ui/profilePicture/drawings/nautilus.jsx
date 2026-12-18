import { STROKE } from '../ink'
import { rng, between, toPath } from '../random'
import { isSand } from '../colours'

// Nautilus: a log spiral shell with its chambers
export function Nautilus({ n, colour }) {
  const r = rng(n + 9898)
  const b = between(r, 0.17, 0.22)
  const tMax = Math.PI * 3
  const a = 9 / Math.exp(b * tMax)
  const rot = r() * Math.PI * 2
  const flip = r() < 0.5 ? -1 : 1
  const at = (t) => {
    const rad = a * Math.exp(b * t)
    return [12.8 + rad * Math.cos(flip * t + rot), 12 + rad * Math.sin(flip * t + rot)]
  }
  const spiral = Array.from({ length: 121 }, (_, i) => at((i / 120) * tMax))
  const septa = []
  for (let t = tMax - 0.45; t > 2 * Math.PI + 0.2; t -= 0.55) {
    const [x1, y1] = at(t)
    const [x2, y2] = at(t - 2 * Math.PI)
    septa.push(`M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}`)
  }
  return (
    <g filter="url(#ink-felt)">
      <path d={toPath(spiral, true)} fill={colour.tone} opacity={isSand(colour) ? 0.5 : 0.7} />
      <path d={septa.join('')} {...STROKE} strokeWidth="0.8" />
      <path d={toPath(spiral)} {...STROKE} strokeWidth="1.5" />
    </g>
  )
}
