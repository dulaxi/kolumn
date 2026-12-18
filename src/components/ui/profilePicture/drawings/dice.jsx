import { rng, between } from '../random'

// Dice: one or two dice, rolled
const PIPS = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
}
function Die({ x, y, size, rot, value, fill, pip, outline }) {
  const q = size * 0.27
  return (
    <g transform={`rotate(${rot.toFixed(1)} ${x} ${y})`}>
      <rect x={x - size / 2} y={y - size / 2} width={size} height={size} rx={size * 0.22} fill={fill} stroke={outline ? 'currentColor' : 'none'} strokeWidth="1" />
      {PIPS[value].map(([px, py], i) => <circle key={i} cx={x + px * q} cy={y + py * q} r={size * 0.09} fill={pip} />)}
    </g>
  )
}
export function Dice({ n, colour, tinted }) {
  const r = rng(n + 9292)
  const two = r() < 0.55
  const roll = () => 1 + Math.floor(r() * 6)
  return (
    <g filter="url(#ink-felt)">
      {two ? (
        <>
          <Die x={8.6} y={9.8} size={7.6} rot={between(r, -18, 18)} value={roll()} fill="var(--surface-card)" pip="currentColor" outline />
          <Die x={15.6} y={14.8} size={7} rot={between(r, -18, 18)} value={roll()} fill={colour.tone} pip="currentColor" />
        </>
      ) : (
        <Die x={12} y={12} size={11} rot={between(r, -20, 20)} value={roll()} fill={r() < 0.5 || tinted ? colour.tone : "var(--surface-card)"} pip="currentColor" outline />
      )}
    </g>
  )
}
