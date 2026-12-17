import { STROKE } from '../ink'
import { rng, pick, between, toPath } from '../random'

// Stitches: a running stitch in thread, with the odd knot
export function Stitches({ n, colour, tinted }) {
  const r = rng(n + 1717)
  const kind = pick(r, ['circle', 'wave', 'spiral', 'cross', 'square', 'zig'])
  let d
  if (kind === 'circle') d = 'M12 5.2a6.8 6.8 0 1 1-.01 0'
  else if (kind === 'cross') d = 'M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5'
  else if (kind === 'square') d = 'M6.5 6.5h11v11h-11z'
  else if (kind === 'zig') d = 'M4 15l4-6 4 6 4-6 4 6'
  else if (kind === 'wave') {
    const pts = []
    for (let i = 0; i <= 80; i++) pts.push([3 + (18 * i) / 80, 12 + 4 * Math.sin((i / 80) * Math.PI * 3)])
    d = toPath(pts)
  } else {
    const pts = []
    for (let i = 0; i <= 160; i++) {
      const th = (i / 160) * Math.PI * 4.2
      pts.push([12 + (0.5 + th * 0.55) * Math.cos(th), 12 + (0.5 + th * 0.55) * Math.sin(th)])
    }
    d = toPath(pts)
  }
  const tilt = Math.floor(r() * 4) * 22.5
  const knots = Math.floor(r() * 3)
  return (
    <g filter="url(#ink-felt)" transform={`rotate(${tilt} 12 12)`}>
      <path d={d} {...STROKE} strokeWidth="1.5" strokeDasharray="1 2.7" stroke={tinted ? colour.tone : "currentColor"} />
      {Array.from({ length: knots }, (_, i) => <circle key={i} cx={between(r, 6, 18)} cy={between(r, 6, 18)} r="1.3" />)}
    </g>
  )
}
