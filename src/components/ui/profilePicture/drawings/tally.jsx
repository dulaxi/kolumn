import { STROKE } from '../ink'
import { rng, between } from '../random'

// Tally: two to nine marks, counted in fives
export function Tally({ n, colour }) {
  const r = rng(n + 5353)
  const count = 2 + Math.floor(r() * 8)
  const groups = []
  for (let left = count; left > 0; left -= 5) groups.push(Math.min(5, left))
  const step = 2.2
  const widthOf = (g) => (Math.min(g, 4) - 1) * step
  const total = groups.reduce((s, g) => s + widthOf(g), 0) + (groups.length - 1) * 3.4
  let x = 12 - total / 2
  const lines = []
  groups.forEach((g, gi) => {
    const x0 = x
    for (let i = 0; i < Math.min(g, 4); i++) {
      const lean = between(r, -0.6, 0.6)
      lines.push(<path key={`${gi}-${i}`} d={`M${(x + lean).toFixed(2)} ${between(r, 6.6, 7.6).toFixed(2)}L${(x - lean).toFixed(2)} ${between(r, 16.4, 17.4).toFixed(2)}`} {...STROKE} strokeWidth="1.6" />)
      x += step
    }
    x -= step
    if (g === 5) lines.push(<path key={`${gi}-d`} d={`M${(x0 - 1.4).toFixed(2)} 14.8L${(x + 1.4).toFixed(2)} 9`} {...STROKE} strokeWidth="1.6" style={{ color: colour.tone }} />)
    x += 3.4
  })
  return <g filter="url(#ink-felt)">{lines}</g>
}
