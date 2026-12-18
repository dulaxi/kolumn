import { rng, pick, between } from '../random'

// Kaleidoscope: one small shape, turned five to eight times
export function Kaleidoscope({ n, colour, tinted }) {
  const r = rng(n + 4141)
  const k = 5 + Math.floor(r() * 4)
  const petal = pick(r, ['ellipse', 'tri', 'dot', 'drop'])
  const d = between(r, 4.8, 6.6)
  const inner = pick(r, ['dots', 'none', 'ring'])
  const shape = {
    ellipse: <ellipse cx="12" cy={12 - d} rx="1.5" ry="2.6" />,
    tri: <path d={`M12 ${12 - d - 2.6}l2.1 3.8h-4.2z`} />,
    dot: <circle cx="12" cy={12 - d} r="1.7" />,
    drop: <path d={`M12 ${12 - d - 2.8}c1.6 1.8 1.9 3.2 0 4.6-1.9-1.4-1.6-2.8 0-4.6z`} />,
  }[petal]
  return (
    <g filter="url(#ink-felt)">
      {Array.from({ length: k }, (_, i) => <g key={i} fill={tinted && i % 2 ? colour.tone : undefined} transform={`rotate(${(360 * i) / k} 12 12)`}>{shape}</g>)}
      {inner === 'dots' && Array.from({ length: k }, (_, i) => <circle key={`d${i}`} cx="12" cy={12 - (d - 3.2)} r="0.9" fill={colour.tone} transform={`rotate(${(360 * (i + 0.5)) / k} 12 12)`} />)}
      {inner === 'ring' && <circle cx="12" cy="12" r="2.4" fill="none" stroke={colour.tone} strokeWidth="1.3" />}
      <circle cx="12" cy="12" r="1.1" />
    </g>
  )
}
