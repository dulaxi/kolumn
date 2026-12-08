import { describe, it, expect } from 'vitest'
import { ANIMATIONS } from '../components/klay/scenes/index'

// Task 7 — dashMorning group: `sweep`, `ship`, `sprout-columns`, one picked
// per visit for the Dashboard's morning slot. Klay perches at the right edge
// looking back at the content, so every frame faces left and every prop sits
// on his left.
const NAMES = ['sweep', 'ship', 'sprout-columns']
const width = (art) => Math.max(...art.map((r) => r.length))

describe('klay dashMorning scenes', () => {
  for (const n of NAMES) {
    it(`${n} is registered and is not a placeholder`, () => {
      expect(ANIMATIONS[n]).toBeDefined()
      expect(ANIMATIONS[n].placeholder).toBeUndefined()
    })

    it(`${n}: every frame faces left`, () => {
      for (const f of ANIMATIONS[n].frames) expect(f.klay.facing).toBe('left')
    })

    it(`${n}: every prop sits on Klay's left`, () => {
      const frames = ANIMATIONS[n].frames
      const layers = frames.flatMap((f) => (f.layers ?? []).map((l) => ({ l, f })))
      expect(layers.length).toBeGreaterThan(0)
      for (const { l, f } of layers) expect(l.x + width(l.art)).toBeLessThanOrEqual(f.klay.x)
    })

    it(`${n}: Klay sits at the right edge of the canvas`, () => {
      const a = ANIMATIONS[n]
      expect(a.frames[0].klay.x + 24).toBe(a.w)
    })
  }

  it('the three share one canvas, so the slot never changes size', () => {
    const sizes = NAMES.map((n) => `${ANIMATIONS[n].w}x${ANIMATIONS[n].h}`)
    expect(new Set(sizes).size).toBe(1)
  })
})
