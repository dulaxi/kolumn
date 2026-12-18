import { useId } from 'react'
import { STROKE } from '../ink'
import { rng, between, safeId } from '../random'

// Planets: a striped planet, maybe a ring, maybe moons
export function Planet({ n, colour }) {
  const id = safeId(useId())
  const r = rng(n + 6363)
  const pr = between(r, 4.4, 5.8)
  const ring = r() < 0.6
  const tilt = between(r, -30, 30)
  const inkBody = r() < 0.5
  const stripes = Array.from({ length: 1 + Math.floor(r() * 3) }, () => [between(r, -pr, pr), between(r, 0.8, 1.8)])
  const moons = Array.from({ length: Math.floor(r() * 3) }, () => {
    const a = r() * Math.PI * 2
    return [12 + 9 * Math.cos(a), 12 + 9 * Math.sin(a), between(r, 0.7, 1.3)]
  })
  const rx = pr + 4
  const ry = between(r, 1.6, 2.6)
  return (
    <g filter="url(#ink-felt)">
      <clipPath id={id}><circle cx="12" cy="12" r={pr} /></clipPath>
      {ring && <path d={`M${-rx} 0A${rx} ${ry} 0 0 1 ${rx} 0`} transform={`translate(12 12) rotate(${tilt.toFixed(1)})`} {...STROKE} strokeWidth="1.2" />}
      <circle cx="12" cy="12" r={pr} fill={inkBody ? 'currentColor' : colour.tone} />
      <g clipPath={`url(#${id})`} transform={`rotate(${tilt.toFixed(1)} 12 12)`}>
        {stripes.map(([y, t], i) => <rect key={i} x="4" y={12 + y - t / 2} width="16" height={t} fill={inkBody ? colour.tone : 'currentColor'} />)}
      </g>
      {ring && <path d={`M${-rx} 0A${rx} ${ry} 0 0 0 ${rx} 0`} transform={`translate(12 12) rotate(${tilt.toFixed(1)})`} {...STROKE} strokeWidth="1.2" />}
      {moons.map(([x, y, rad], i) => <circle key={i} cx={x} cy={y} r={rad} />)}
    </g>
  )
}
