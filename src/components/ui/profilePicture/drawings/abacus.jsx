import { STROKE } from '../ink'
import { rng } from '../random'

// Abacus: beads slid along three wires
export function Abacus({ n, colour }) {
  const r = rng(n + 1109)
  const toneRow = Math.floor(r() * 3)
  return (
    <g filter="url(#ink-felt)">
      {[7, 12, 17].map((y, row) => {
        const beads = 3 + Math.floor(r() * 3)
        const left = Math.floor(r() * (beads + 1))
        const xs = []
        for (let i = 0; i < left; i++) xs.push(5.2 + i * 3.1)
        for (let i = 0; i < beads - left; i++) xs.push(18.8 - i * 3.1)
        return (
          <g key={y}>
            <path d={`M3.5 ${y}H20.5`} {...STROKE} strokeWidth="0.6" />
            {xs.map((x, i) => <ellipse key={i} cx={x} cy={y} rx="1.45" ry="1.9" fill={row === toneRow ? colour.tone : 'currentColor'} />)}
          </g>
        )
      })}
    </g>
  )
}
