import { STROKE, blobAt } from '../ink'
import { rng, between } from '../random'

// Contours: a little topographic map
export function Contours({ n, colour }) {
  const r = rng(n + 1919)
  const levels = 3 + Math.floor(r() * 3)
  const a = [between(r, 0.6, 1.8), between(r, 0.2, 1.1), between(r, 0, 0.6)]
  const p = [r() * 6.28, r() * 6.28, r() * 6.28]
  const peak = [12 + between(r, -3, 3), 12 + between(r, -3, 3)]
  const rings = Array.from({ length: levels }, (_, k) => {
    const f = k / levels
    const s = 1 - f * 0.7
    return blobAt(12 + (peak[0] - 12) * f, 12 + (peak[1] - 12) * f, 9 - f * 8, a.map((v) => v * s), p)
  })
  return (
    <>
      <g filter="url(#ink-pencil)">{rings.map((d, i) => <path key={i} d={d} {...STROKE} strokeWidth="0.9" />)}</g>
      <circle cx={peak[0]} cy={peak[1]} r="1.4" fill={colour.tone} />
    </>
  )
}
