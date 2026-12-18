import { STROKE, Tint } from '../ink'
import { rng, pick, between } from '../random'
import { toneFill } from '../colours'

// Monogram: your initial, in marker, with one doodle
export function Monogram({ n, colour }) {
  const r = rng(n + 2525)
  const letter = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[n % 26]
  const deco = pick(r, ['underline', 'dot', 'circle', 'tick'])
  const tilt = between(r, -8, 8)
  return (
    <g transform={`rotate(${tilt.toFixed(1)} 12 12)`}>
      {deco === 'dot' && <circle cx="16.6" cy="8.2" r="3" fill={toneFill(colour)} />}
      {deco === 'circle' && (
        <Tint color={colour.tone}><g filter="url(#ink-felt)"><ellipse cx="12" cy="12" rx="8.2" ry="7.4" {...STROKE} strokeWidth="1.6" transform="rotate(-12 12 12)" /></g></Tint>
      )}
      <g filter="url(#ink-felt)">
        <text x="12" y="17.6" textAnchor="middle" fontSize="16" fontWeight="600" className="font-heading" fill="currentColor">{letter}</text>
      </g>
      {deco === 'underline' && (
        <Tint color={colour.tone}><g filter="url(#ink-felt)"><path d="M6.5 19.6q5.5-1.8 11 .2" {...STROKE} strokeWidth="1.8" /></g></Tint>
      )}
      {deco === 'tick' && (
        <Tint color={colour.tone}><g filter="url(#ink-felt)"><path d="M16.5 5.5l1 1.4 2.4-2.6" {...STROKE} strokeWidth="1.6" /></g></Tint>
      )}
    </g>
  )
}
