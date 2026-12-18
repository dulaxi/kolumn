import { useId } from 'react'
import { safeId } from '../random'
import { STROKE } from '../ink'

function Crescent() {
  const id = safeId(useId())
  return (
    <>
      <mask id={id}>
        <rect width="24" height="24" fill="white" />
        <circle cx="15" cy="10" r="5" fill="black" />
      </mask>
      <circle cx="12" cy="12" r="6.5" mask={`url(#${id})`} />
    </>
  )
}
const MARKS = [
  () => <Crescent />,
  () => <path d="M7 17.5V12a5 5 0 0 1 10 0v5.5" {...STROKE} strokeWidth="3" />,
  () => <><circle cx="12" cy="7.6" r="2.5" /><circle cx="7.6" cy="15.2" r="2.5" /><circle cx="16.4" cy="15.2" r="2.5" /></>,
  () => <path d="M5 12.5c2.3-3.2 4.7-3.2 7 0s4.7 3.2 7 0" {...STROKE} strokeWidth="2.8" />,
  () => <><circle cx="12" cy="8.7" r="3.3" /><circle cx="15.3" cy="12" r="3.3" /><circle cx="12" cy="15.3" r="3.3" /><circle cx="8.7" cy="12" r="3.3" /></>,
  () => <><path d="M12 18.5V12" {...STROKE} strokeWidth="2.4" /><path d="M12 12C12 8.5 9.5 6 5.5 6c0 3.8 2.6 6 6.5 6z" /><path d="M12 12c0-3.5 2.5-6 6.5-6 0 3.8-2.6 6-6.5 6z" /></>,
  () => <><circle cx="12" cy="12" r="5.6" {...STROKE} strokeWidth="2.2" /><path d="M12 5.3a6.7 6.7 0 0 0 0 13.4z" /></>,
  () => <path d="M12 4.8c4.3 3.2 4.3 11.2 0 14.4-4.3-3.2-4.3-11.2 0-14.4z" />,
  () => <><circle cx="12" cy="12" r="5.8" {...STROKE} strokeWidth="2.2" /><circle cx="16.1" cy="7.9" r="2.6" /></>,
  () => <path d="M12 12c-1.8-2.8-6-2.8-6 0s4.2 2.8 6 0 6-2.8 6 0-4.2 2.8-6 0z" {...STROKE} strokeWidth="2.4" />,
]
export function Marks({ n }) {
  return <g filter="url(#ink-felt)">{MARKS[n % MARKS.length]()}</g>
}
