import { STROKE, blobPath } from '../ink'
import { between, pick, rng } from '../random'
import { toneFill, toneOpacity } from '../colours'

// eslint-disable-next-line react-refresh/only-export-components -- shared with Sticker
export const PEBBLE_MARKS = [
  (x, y) => <path d={`M${x - 6} ${y + 1}C${x - 2} ${y - 2} ${x + 2} ${y + 2} ${x + 7} ${y - 1}`} {...STROKE} strokeWidth="2.6" />,
  (x, y) => <circle cx={x} cy={y} r="2.6" />,
  (x, y) => <><circle cx={x - 2.6} cy={y} r="1.8" /><circle cx={x + 2.6} cy={y} r="1.8" /></>,
  (x, y) => <path d={`M${x - 3} ${y - 3}l6 6M${x + 3} ${y - 3}l-6 6`} {...STROKE} strokeWidth="2.4" />,
  (x, y) => <path d={`M${x - 4} ${y}l2.6 2.8 5.6-6`} {...STROKE} strokeWidth="2.4" />,
  (x, y) => <circle cx={x} cy={y} r="3.2" {...STROKE} strokeWidth="2.2" />,
  (x, y) => <path d={`M${x - 5} ${y + 2}a5 5 0 0 1 10 0`} {...STROKE} strokeWidth="2.6" />,
  (x, y) => <path d={`M${x} ${y - 7}v12`} {...STROKE} strokeWidth="2.6" />,
]
// blob: 'tone' | 'ink' | 'outline'; mark colour: 'ink' | 'tone' | 'paper'
export function Pebble({ n, colour, blob = 'tone', mark = 'ink' }) {
  const r = rng(n + 303)
  const m = pick(r, PEBBLE_MARKS)
  const x = 12 + between(r, -3.5, 3.5)
  const y = 12 + between(r, -3.5, 3.5)
  const markColour = mark === 'tone' ? colour.tone : mark === 'paper' ? 'var(--surface-page)' : undefined
  return (
    <>
      {blob === 'outline' ? (
        <g filter="url(#ink-felt)"><path d={blobPath(r, 8.4, 1.5)} {...STROKE} strokeWidth="1.7" /></g>
      ) : (
        <path d={blobPath(r, 9.4, 1.5)} fill={blob === 'ink' ? 'currentColor' : toneFill(colour)} opacity={blob === 'ink' ? 1 : toneOpacity(colour)} />
      )}
      <g filter="url(#ink-felt)" style={markColour ? { color: markColour } : undefined}>{m(x, y)}</g>
    </>
  )
}
