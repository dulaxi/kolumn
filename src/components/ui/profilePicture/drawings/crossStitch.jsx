import { STROKE } from '../ink'
import { rng } from '../random'

// Cross-stitch: a mirrored 5×5 sampler, stitched in X's
export function CrossStitch({ n, colour }) {
  const r = rng(n + 4343)
  const cells = []
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 3; x++) {
      if (r() < 0.5) {
        const tone = r() < 0.3
        cells.push([x, y, tone])
        if (x < 2) cells.push([4 - x, y, tone])
      }
    }
  }
  if (cells.length < 4) cells.push([2, 1, false], [2, 2, true], [2, 3, false])
  const s = 2.8
  return (
    <g filter="url(#ink-felt)">
      {cells.map(([x, y, tone], i) => {
        const x0 = 5 + x * s + 0.45
        const y0 = 5 + y * s + 0.45
        const x1 = x0 + s - 0.9
        const y1 = y0 + s - 0.9
        return <path key={i} d={`M${x0} ${y0}L${x1} ${y1}M${x1} ${y0}L${x0} ${y1}`} {...STROKE} strokeWidth="0.9" style={tone ? { color: colour.tone } : undefined} />
      })}
    </g>
  )
}
