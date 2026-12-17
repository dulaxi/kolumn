import { STROKE } from '../ink'
import { rng, between } from '../random'

// Waveform: a voice, drawn as marker bars
export function Waveform({ n, colour }) {
  const r = rng(n + 3535)
  const bars = 5 + 2 * Math.floor(r() * 3)
  const gap = 15 / (bars - 1)
  const f = [between(r, 0.5, 1.5), between(r, 1.5, 3)]
  const ph = [r() * 6.28, r() * 6.28]
  const hi = Math.floor(r() * bars)
  return (
    <g filter="url(#ink-felt)">
      {Array.from({ length: bars }, (_, i) => {
        const t = i / (bars - 1)
        const h = 2 + 11 * Math.abs(0.55 * Math.sin(f[0] * t * Math.PI + ph[0]) + 0.45 * Math.sin(f[1] * t * Math.PI + ph[1]))
        const x = 4.5 + i * gap
        return <path key={i} d={`M${x.toFixed(2)} ${(12 - h / 2).toFixed(2)}V${(12 + h / 2).toFixed(2)}`} {...STROKE} strokeWidth={bars > 7 ? 1.4 : 1.9} style={i === hi ? { color: colour.tone } : undefined} />
      })}
    </g>
  )
}
