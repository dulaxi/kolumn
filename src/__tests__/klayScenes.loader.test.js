import { describe, it, expect } from 'vitest'
import { ANIMATIONS } from '../components/klay/scenes/index'
import { BASE, SINK } from '../components/klay/poses'

// The loader's floor on frame length: ~6 fps. Anything faster reads twitchy
// for something that may loop for seconds.
const MIN_FRAME_MS = 160

// The front (right, near-side) foot, read off BASE's sole row as the
// rightmost run of solid pixels; the lifted pose is BASE with that foot's
// bottom two rows (one logical pixel) cleared.
const sole = BASE.at(-1)
const runs = [...sole.matchAll(/[^.]+/g)].map((m) => [m.index, m.index + m[0].length])
const [footStart, footEnd] = runs.at(-1)
const TAP_UP = BASE.map((row, y) =>
  y >= BASE.length - 2 ? row.slice(0, footStart) + '.'.repeat(footEnd - footStart) + row.slice(footEnd) : row
)

// Task 4 — loader group: `tap`, shown while a board or route loads.
describe('klay loader scenes', () => {
  const tap = ANIMATIONS.tap

  it('tap is registered', () => {
    expect(tap).toBeDefined()
  })

  it('tap loops in 1000-2000 ms over at least 3 frames', () => {
    const total = tap.frames.reduce((t, f) => t + f.ms, 0)
    expect(total).toBeGreaterThanOrEqual(1000)
    expect(total).toBeLessThanOrEqual(2000)
    expect(tap.frames.length).toBeGreaterThanOrEqual(3)
  })

  it(`tap stays calm: no frame shorter than ${MIN_FRAME_MS} ms`, () => {
    for (const f of tap.frames) if (f.beat !== 'blink') expect(f.ms).toBeGreaterThanOrEqual(MIN_FRAME_MS)
  })

  it('tap is BASE, the front foot lifted, and SINK — nothing else', () => {
    expect(runs).toHaveLength(2) // two feet on the floor
    expect(footEnd).toBeGreaterThan(footStart)
    const poses = tap.frames.map((f) => f.klay.pose)
    expect(poses.some((p) => p.join() === TAP_UP.join())).toBe(true)
    for (const p of poses) expect([BASE, TAP_UP, SINK].map((q) => q.join())).toContain(p.join())
  })
})
