import { STROKE, blobAt } from '../ink'
import { rng, between } from '../random'

// Watercolour: a wet wash of colour, a pencil line that misses
export function Watercolour({ n, colour }) {
  const r = rng(n + 6767)
  const a = [between(r, 0.6, 1.6), between(r, 0.2, 1), between(r, 0, 0.5)]
  const p = [r() * 6.28, r() * 6.28, r() * 6.28]
  const cx = 12 + between(r, -1, 1)
  const cy = 12 + between(r, -1, 1)
  const wash = colour.tone
  const offset = [between(r, -1.8, 1.8), between(r, -1.8, 1.8)]
  return (
    <>
      <g filter="url(#ink-wet)">
        <path d={blobAt(cx, cy, 7.4, a, p)} fill={wash} opacity="0.35" />
        <path d={blobAt(cx + 0.6, cy + 0.4, 6, a, p.map((v) => v + 1))} fill={wash} opacity="0.35" />
        <path d={blobAt(cx, cy, 7.4, a, p)} fill="none" stroke={wash} strokeWidth="0.7" opacity="0.8" />
      </g>
      <g filter="url(#ink-pencil)">
        <path d={blobAt(cx + offset[0], cy + offset[1], 6.6, a.map((v) => v * 0.6), p.map((v) => v + 2))} {...STROKE} strokeWidth="0.8" />
      </g>
    </>
  )
}

// ═════════════════════ New ideas (round 6) ═══════════════════════════
