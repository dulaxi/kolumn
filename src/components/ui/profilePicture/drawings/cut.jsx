import { between, pick, rng } from '../random'

const CUTS = [
  (t) => <path d="M2 14a10 10 0 0 1 20 0z" transform={`rotate(${t} 12 12)`} />,
  (t) => <path d="M12 2c6 4.5 6 15.5 0 20-6-4.5-6-15.5 0-20z" transform={`rotate(${t} 12 12)`} />,
  (t) => <path d="M3 20L12 3l9 17z" transform={`rotate(${t} 12 12)`} />,
  (t) => <path d="M5 22V13a7 7 0 0 1 14 0v9z" transform={`rotate(${t} 12 12)`} />,
  (t) => <rect x="2" y="9" width="20" height="7" transform={`rotate(${t} 12 12)`} />,
]
export function CutPaper({ n, colour, inkBig = false, third = false }) {
  const r = rng(n + 505)
  const big = pick(r, CUTS)
  const turn = Math.floor(r() * 8) * 45
  const sx = 12 + between(r, -4, 4)
  const sy = 12 + between(r, -4, 4)
  const sr = between(r, 2.4, 3.4)
  const stripTurn = between(r, -60, 60)
  return (
    <g filter="url(#ink-paper)">
      <g fill={inkBig ? 'currentColor' : colour.tone}>{big(turn)}</g>
      {third && <rect x="4" y="13.2" width="16" height="3" fill="var(--surface-card)" transform={`rotate(${stripTurn.toFixed(1)} 12 12)`} />}
      <circle cx={sx} cy={sy} r={sr} fill={inkBig ? colour.tone : 'currentColor'} />
    </g>
  )
}
