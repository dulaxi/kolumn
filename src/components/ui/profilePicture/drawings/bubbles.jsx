import { STROKE } from '../ink'
import { rng, between } from '../random'

// Bubbles: a handful of drawn circles, a few filled
export function Bubbles({ n, colour }) {
  const r = rng(n + 5555)
  const count = 4 + Math.floor(r() * 4)
  const bubbles = []
  for (let guard = 0; bubbles.length < count && guard < 300; guard++) {
    const rad = between(r, 1.4, 4.8)
    const a = r() * Math.PI * 2
    const d = Math.sqrt(r()) * (9 - rad)
    const b = [12 + d * Math.cos(a), 12 + d * Math.sin(a), rad]
    if (bubbles.every((q) => Math.hypot(q[0] - b[0], q[1] - b[1]) > (q[2] + b[2]) * 0.8)) bubbles.push(b)
  }
  return (
    <g filter="url(#ink-felt)">
      {bubbles.map(([x, y, rad], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={rad} fill={i % 3 === 0 ? colour.tone : 'none'} stroke="currentColor" strokeWidth="1.1" />
          {rad > 3 && <path d={`M${x - rad * 0.55} ${y - rad * 0.1}a${rad * 0.6} ${rad * 0.6} 0 0 1 ${rad * 0.5} ${-rad * 0.45}`} {...STROKE} strokeWidth="0.9" />}
        </g>
      ))}
    </g>
  )
}
