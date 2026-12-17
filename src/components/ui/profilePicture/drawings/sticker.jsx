import { PEBBLE_MARKS } from './pebble'
import { blobPath } from '../ink'
import { rng, pick, toPath } from '../random'

// Sticker: a die-cut sticker with one corner peeling
export function Sticker({ n, colour }) {
  const r = rng(n + 5151)
  const shape = blobPath(r, 7.4, 1.1)
  const mark = pick(r, PEBBLE_MARKS)
  const a = r() * Math.PI * 2
  const R = 9
  const A = [12 + R * Math.cos(a - 0.5), 12 + R * Math.sin(a - 0.5)]
  const B = [12 + R * Math.cos(a + 0.5), 12 + R * Math.sin(a + 0.5)]
  const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]
  const out = [12 + 14 * Math.cos(a), 12 + 14 * Math.sin(a)]
  const tipIn = [mid[0] - (Math.cos(a) * 3.2), mid[1] - (Math.sin(a) * 3.2)]
  return (
    <>
      <path d={shape} fill="currentColor" opacity="0.14" transform="translate(0.5 0.8)" />
      <path d={shape} fill={colour.tone} stroke="var(--surface-card)" strokeWidth="2.2" strokeLinejoin="round" />
      <g filter="url(#ink-felt)">{mark(12, 12)}</g>
      <path d={toPath([A, out, B], true)} fill="var(--av-bg)" />
      <path d={toPath([A, tipIn, B], true)} fill="var(--surface-card)" stroke="currentColor" strokeOpacity="0.18" strokeWidth="0.4" strokeLinejoin="round" />
    </>
  )
}
