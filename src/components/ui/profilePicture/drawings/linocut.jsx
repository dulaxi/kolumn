import { useId } from 'react'
import { blobPath } from '../ink'
import { rng, between, safeId } from '../random'

// Linocut: a solid shape with carved gouge lines
export function Linocut({ n, colour, tinted }) {
  const id = safeId(useId())
  const r = rng(n + 3333)
  const shape = blobPath(r, 8, 1.3)
  const a = between(r, 0, 180)
  const cuts = []
  for (let o = between(r, -2, 1); o <= 8; o += 1.7) {
    const s = between(r, -8, -2)
    const e = between(r, 1, 8)
    cuts.push(`M${s.toFixed(2)} ${o.toFixed(2)}L${e.toFixed(2)} ${(o + between(r, -0.4, 0.4)).toFixed(2)}`)
  }
  return (
    <>
      <clipPath id={id}><path d={shape} /></clipPath>
      <g filter="url(#ink-felt)">
        <path d={shape} fill={tinted ? colour.tone : undefined} />
        <g clipPath={`url(#${id})`}>
          <path d={cuts.join("")} transform={`translate(12 12) rotate(${a.toFixed(1)})`} stroke={tinted ? "currentColor" : "var(--av-bg)"} strokeWidth="0.85" strokeLinecap="round" fill="none" />
        </g>
      </g>
    </>
  )
}
