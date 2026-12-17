import { STROKE, blobPath } from '../ink'
import { between, rng } from '../random'
import { isSand, toneFill } from '../colours'

const DAB_PATTERNS = [
  [[12, 12, 4.2]],
  [[8.5, 12, 2.6], [15.5, 12, 2.6]],
  [[7.5, 16.5, 2.2], [12, 12, 2.2], [16.5, 7.5, 2.2]],
  [[12, 7.6, 2.3], [7.6, 15.2, 2.3], [16.4, 15.2, 2.3]],
  [[8.5, 8.5, 2], [15.5, 8.5, 2], [8.5, 15.5, 2], [15.5, 15.5, 2]],
  [[7.5, 7.5, 1.8], [16.5, 7.5, 1.8], [12, 12, 1.8], [7.5, 16.5, 1.8], [16.5, 16.5, 1.8]],
  [[6.5, 14, 1.7], [9.5, 10, 1.7], [14.5, 10, 1.7], [17.5, 14, 1.7]],
  [[10.5, 10.5, 3.6], [16.5, 16, 1.8]],
  [[12, 6.8, 1.9], [12, 12, 1.9], [12, 17.2, 1.9]],
  [[8.5, 7.5, 1.7], [15.5, 7.5, 1.7], [8.5, 12, 1.7], [15.5, 12, 1.7], [8.5, 16.5, 1.7], [15.5, 16.5, 1.7]],
]
// mode: 'ink' | 'mixed' (ink and colour) | 'dash' (short marker dashes)
export function Dabs({ n, colour, mode = 'ink' }) {
  const r = rng(n + 707)
  const pattern = DAB_PATTERNS[n % DAB_PATTERNS.length]
  const angle = between(r, 0, 180)
  return (
    <g filter="url(#ink-felt)">
      {pattern.map(([x, y, rad], i) => {
        const jx = x + between(r, -0.5, 0.5)
        const jy = y + between(r, -0.5, 0.5)
        if (mode === "dash" || mode === "dashmix") {
          const a = ((angle + between(r, -12, 12)) * Math.PI) / 180
          const L = rad * 1.1
          return <path key={i} d={`M${(jx - L * Math.cos(a)).toFixed(2)} ${(jy - L * Math.sin(a)).toFixed(2)}L${(jx + L * Math.cos(a)).toFixed(2)} ${(jy + L * Math.sin(a)).toFixed(2)}`} {...STROKE} strokeWidth={rad * 0.95} stroke={mode === "dashmix" && i % 2 ? colour.tone : "currentColor"} />
        }
        return (
          <ellipse key={i} cx={jx} cy={jy} rx={rad * between(r, 0.9, 1.1)} ry={rad * between(r, 0.85, 1.05)} fill={mode === 'mixed' && i % 2 ? colour.tone : undefined} />
        )
      })}
    </g>
  )
}
export function BigDab({ n, colour }) {
  const r = rng(n + 808)
  const cx = 12 + between(r, -2.5, 2.5)
  const cy = 12 + between(r, -2.5, 2.5)
  const a = between(r, 0, Math.PI * 2)
  return (
    <g filter="url(#ink-felt)">
      <path d={blobPath(r, 6.6, 1.3, cx, cy)} fill={toneFill(colour)} opacity={isSand(colour) ? 1 : 0.8} />
      <circle cx={cx + 6.4 * Math.cos(a)} cy={cy + 6.4 * Math.sin(a)} r="2.1" />
    </g>
  )
}
