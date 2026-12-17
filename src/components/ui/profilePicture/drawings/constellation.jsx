import { STROKE } from '../ink'
import { rng, toPath } from '../random'

// Constellations: dots joined by a pencil line
export function Constellation({ n, colour, tinted }) {
  const r = rng(n + 1313)
  const count = 3 + Math.floor(r() * 3)
  const pts = []
  for (let guard = 0; pts.length < count && guard < 300; guard++) {
    const a = r() * Math.PI * 2
    const d = Math.sqrt(r()) * 7.2
    const p = [12 + d * Math.cos(a), 12 + d * Math.sin(a)]
    if (pts.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 4.4)) pts.push(p)
  }
  // Nearest-neighbour walk, so the line never crosses itself much.
  const order = [pts[0]]
  const left = pts.slice(1)
  while (left.length) {
    const last = order[order.length - 1]
    let best = 0
    left.forEach((q, i) => { if (Math.hypot(q[0] - last[0], q[1] - last[1]) < Math.hypot(left[best][0] - last[0], left[best][1] - last[1])) best = i })
    order.push(left.splice(best, 1)[0])
  }
  const big = Math.floor(r() * order.length)
  return (
    <>
      <g filter="url(#ink-pencil)" style={tinted ? { color: colour.tone } : undefined}><path d={toPath(order)} {...STROKE} strokeWidth={tinted ? 1.3 : 1} /></g>
      <g filter="url(#ink-felt)">{order.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === big ? 2.3 : 1.4} fill={tinted && i === big ? colour.tone : undefined} />)}</g>
    </>
  )
}
