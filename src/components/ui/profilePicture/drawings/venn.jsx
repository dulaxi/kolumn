import { useId } from 'react'
import { rng, between, safeId } from '../random'

// Venn: two or three circles, the overlap in ink
export function Venn({ n, colour }) {
  const id = safeId(useId())
  const r = rng(n + 7171)
  const three = r() < 0.35
  const rad = three ? 4.8 : between(r, 5, 6)
  const sep = rad * between(r, 0.85, 1.15)
  const rot = r() * Math.PI * 2
  const centres = three
    ? [0, 1, 2].map((k) => [12 + sep * 0.62 * Math.cos(rot + k * 2.094), 12 + sep * 0.62 * Math.sin(rot + k * 2.094)])
    : [0, 1].map((k) => [12 + (sep / 2) * Math.cos(rot + k * Math.PI), 12 + (sep / 2) * Math.sin(rot + k * Math.PI)])
  return (
    <g filter="url(#ink-paper)">
      <clipPath id={id}><circle cx={centres[0][0]} cy={centres[0][1]} r={rad} /></clipPath>
      <circle cx={centres[0][0]} cy={centres[0][1]} r={rad} fill={colour.tone} />
      <g clipPath={`url(#${id})`}>{centres.slice(1).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={rad} />)}</g>
      {centres.slice(1).map(([x, y], i) => <circle key={`o${i}`} cx={x} cy={y} r={rad} fill="none" stroke="currentColor" strokeWidth="1.2" />)}
    </g>
  )
}
