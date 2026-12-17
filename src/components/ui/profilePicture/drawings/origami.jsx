import { rng, toPath } from '../random'

// Origami: folded paper, each face a different shade
const FOLDS = [
  [[[12, 3.5], [19.5, 11], [12, 20.5]], [[12, 3.5], [12, 20.5], [4.5, 11]]],
  [[[4, 19], [12, 4.5], [12, 19]], [[12, 4.5], [20, 19], [12, 19]]],
  [[[5, 5], [19, 5], [5, 19]], [[19, 5], [19, 19], [5, 19]], [[19, 5], [12, 12], [5, 19]]],
  [[[3.5, 14], [12, 6], [12, 14]], [[12, 6], [20.5, 9.5], [12, 14]], [[12, 14], [17, 19], [8.5, 18.5]]],
  [[[12, 4], [20, 12], [12, 12]], [[20, 12], [12, 20], [12, 12]], [[12, 20], [4, 12], [12, 12]], [[4, 12], [12, 4], [12, 12]]],
  [[[3.5, 12.5], [20.5, 12.5], [16.5, 18.5], [7.5, 18.5]], [[12, 4], [12, 12.5], [5.5, 12.5]], [[12, 4], [18.5, 12.5], [12, 12.5]]],
]
export function Origami({ n, colour }) {
  const r = rng(n + 2727)
  const fold = FOLDS[n % FOLDS.length]
  const turn = Math.floor(r() * 4) * 90
  const fills = [
    { fill: colour.tone, opacity: 1 },
    { fill: 'currentColor', opacity: 0.85 },
    { fill: colour.tone, opacity: 0.5 },
    { fill: 'currentColor', opacity: 0.55 },
  ]
  return (
    <g filter="url(#ink-paper)" transform={`rotate(${turn} 12 12)`}>
      {fold.map((face, i) => <path key={i} d={toPath(face, true)} {...fills[i]} />)}
    </g>
  )
}

// ═════════════════════ New ideas (round 4) ═══════════════════════════
