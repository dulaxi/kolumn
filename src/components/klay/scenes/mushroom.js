// The mushroom teammate (owner-chosen, used by `duo` and `tier-team`):
// copper cap with cream spots, cream stem with a 1-px mist edge (so it reads
// on the cream page), two ink eyes on the stem, two stubby cream feet.
// Authored on the same 2×2 logical grid as Klay, then doubled and edged.
// Its eyes are the only `k` outside Klay (layers carry `eyes: true`), and it
// blinks only in its own colours (Ruling 7) — never through blink().

// dbl(rows) — a logical grid to the fine grid: every cell becomes 2×2.
export const dbl = (rows) => rows.flatMap((r) => { const s = [...r].map((c) => c + c).join(''); return [s, s] })

// mushroom(cap, stem) — double to the fine grid, then edge the stem and
// feet: a cream pixel with transparency beside it, or on the bottom row (the
// soles), becomes mist. The underside between the feet is left cream — an
// edge there reads as a mouth. The cap is copper and needs no edge.
export const mushroom = (cap, stem) => {
  const g = dbl([...cap, ...stem]).map((r) => [...r])
  const at = (y, x) => g[y]?.[x] ?? '.'
  const top = cap.length * 2
  const last = g.length - 1
  return g.map((r, y) =>
    r.map((c, x) => (y >= top && c === 'C' && (at(y, x - 1) === '.' || at(y, x + 1) === '.' || y === last) ? 'S' : c)).join('')
  )
}
