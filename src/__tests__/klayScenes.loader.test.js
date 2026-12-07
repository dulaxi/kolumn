import { describe, it, expect } from 'vitest'
import { ANIMATIONS } from '../components/klay/scenes/index'

// Task 4 — loader group: `tap`, shown while a board or route loads.
describe('klay loader scenes', () => {
  const tap = ANIMATIONS.tap

  it('tap is registered and is not a placeholder', () => {
    expect(tap).toBeDefined()
    expect(tap.placeholder).toBeUndefined()
  })

  it('tap loops in 1000-2000 ms over at least 3 frames', () => {
    const total = tap.frames.reduce((t, f) => t + f.ms, 0)
    expect(total).toBeGreaterThanOrEqual(1000)
    expect(total).toBeLessThanOrEqual(2000)
    expect(tap.frames.length).toBeGreaterThanOrEqual(3)
  })

  it('tap stays calm: no frame faster than ~6 fps', () => {
    for (const f of tap.frames) if (f.beat !== 'blink') expect(f.ms).toBeGreaterThanOrEqual(160)
  })
})
