import { STROKE, blobPath } from '../ink'
import { between, pick, rng } from '../random'
import { isSand, toneFill, toneOpacity } from '../colours'

const EYES = [
  (x, y) => <circle cx={x} cy={y} r="1.5" />,
  (x, y) => <path d={`M${x - 1.6} ${y}a1.6 1.6 0 0 0 3.2 0`} {...STROKE} strokeWidth="1.5" />,
  (x, y) => <path d={`M${x - 1.6} ${y + 0.6}a1.6 1.6 0 0 1 3.2 0`} {...STROKE} strokeWidth="1.5" />,
  (x, y) => <circle cx={x} cy={y} r="1.7" {...STROKE} strokeWidth="1.3" />,
  (x, y) => <path d={`M${x - 1.5} ${y}h3`} {...STROKE} strokeWidth="1.6" />,
]
const MOUTHS = [
  (y) => <path d={`M9 ${y}q3 3 6 0`} {...STROKE} strokeWidth="1.6" />,
  (y) => <path d={`M9.5 ${y + 1}h5`} {...STROKE} strokeWidth="1.6" />,
  (y) => <ellipse cx="12" cy={y + 1} rx="1.4" ry="1.7" />,
  (y) => <path d={`M8.6 ${y}q1.7 2 3.4 0q1.7 2 3.4 0`} {...STROKE} strokeWidth="1.5" />,
  (y) => <path d={`M9 ${y + 2}q3-3 6 0`} {...STROKE} strokeWidth="1.6" />,
]
export function Critter({ n, colour, cheeks = false }) {
  const r = rng(n + 1111)
  const eye = pick(r, EYES)
  const mouth = pick(r, MOUTHS)
  const spread = between(r, 2.6, 3.6)
  const ey = between(r, 9.5, 11)
  return (
    <>
      {cheeks && (
        <g fill={colour.tone} opacity={isSand(colour) ? 0.5 : 0.75} filter="url(#ink-felt)">
          <ellipse cx={12 - spread - 1.4} cy={ey + 3.2} rx="1.9" ry="1.3" />
          <ellipse cx={12 + spread + 1.4} cy={ey + 3.2} rx="1.9" ry="1.3" />
        </g>
      )}
      <g filter="url(#ink-felt)">
        {eye(12 - spread, ey)}
        {eye(12 + spread, ey)}
        {mouth(ey + between(r, 3.6, 4.6))}
      </g>
    </>
  )
}
export function CritterPebble({ n, colour }) {
  return (
    <>
      <path d={blobPath(rng(n + 1212), 10, 1.6)} fill={toneFill(colour)} opacity={toneOpacity(colour)} />
      <Critter n={n} colour={colour} />
    </>
  )
}
