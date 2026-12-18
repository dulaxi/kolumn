import { useId } from 'react'
import { STROKE } from '../ink'
import { safeId } from '../random'

const SPRIGS = [
  () => <><path d="M6 18C6 10 11 6 18 6c0 7-4 12-12 12z" /><path d="M6 18l7-7" stroke="var(--av-bg)" strokeWidth="1.2" strokeLinecap="round" /></>,
  () => <><path d="M12 20V5" {...STROKE} strokeWidth="1.8" /><path d="M12 9c-2-.5-3.5-2-4-4 2 .3 3.6 1.8 4 4zM12 9c2-.5 3.5-2 4-4-2 .3-3.6 1.8-4 4zM12 14c-2.4-.5-4-2.2-4.6-4.6 2.4.3 4.1 2 4.6 4.6zM12 14c2.4-.5 4-2.2 4.6-4.6-2.4.3-4.1 2-4.6 4.6z" /></>,
  () => <>{[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cx="12" cy="7.4" rx="2" ry="3.3" transform={`rotate(${a} 12 12)`} />)}<circle cx="12" cy="12" r="2.2" fill="var(--av-bg)" /></>,
  () => <><path d="M12 20v-7" {...STROKE} strokeWidth="1.8" /><path d="M7.5 6.5l2.2 2 2.3-3 2.3 3 2.2-2v4.5a4.5 4.5 0 0 1-9 0z" /></>,
  () => <><path d="M12 20v-7" {...STROKE} strokeWidth="1.8" /><circle cx="12" cy="8.4" r="2.8" /><circle cx="8.6" cy="12.4" r="2.8" /><circle cx="15.4" cy="12.4" r="2.8" /></>,
  () => <path d="M8 19c0-5-1-8-3-11M12 19c0-6 0-10 1-14M16 19c0-4 1-7 3.5-9" {...STROKE} strokeWidth="2" />,
  () => <><path d="M7 10.5c0-3 2.2-4.5 5-4.5s5 1.5 5 4.5z" /><path d="M8.2 11.5h7.6c0 4.3-1.7 7-3.8 7s-3.8-2.7-3.8-7z" /></>,
  () => <><path d="M7 19c2-3 4-7 4-14" {...STROKE} strokeWidth="1.8" /><path d="M10.6 8l3.4-1M10 11l4-.6M9 14l4 .4M8 16.6l3.4 1" {...STROKE} strokeWidth="1.6" /></>,
  () => <><path d="M5.5 12a6.5 5 0 0 1 13 0z" /><path d="M10.2 12h3.6v6.5h-3.6z" /></>,
  () => <><path d="M12 5c-2 3-4 5-4 9M12 5c1.5 3 3.5 4.5 4 7" {...STROKE} strokeWidth="1.6" /><circle cx="8" cy="16" r="2.8" /><circle cx="16" cy="14.4" r="2.6" /></>,
]
export function Sprig({ n, colour, split }) {
  const id = safeId(useId())
  const art = SPRIGS[n % SPRIGS.length]
  if (!split) return <g filter="url(#ink-felt)">{art()}</g>
  // Two colours: the top (flower, leaf) in colour, the stem in ink.
  return (
    <>
      <clipPath id={`${id}t`}><rect x="-6" y="-6" width="36" height="17.5" /></clipPath>
      <clipPath id={`${id}b`}><rect x="-6" y="11.5" width="36" height="20" /></clipPath>
      <g filter="url(#ink-felt)">
        <g clipPath={`url(#${id}b)`}>{art()}</g>
        <g clipPath={`url(#${id}t)`} style={{ color: colour.tone }}>{art()}</g>
      </g>
    </>
  )
}
