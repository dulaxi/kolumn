import { describe, it, expect } from 'vitest'
import { ANIMATIONS } from '../components/klay/scenes/index'

// Task 8 — dashAfternoon group: `push-card`, `flow`, `progress`, one picked
// per visit for the Dashboard's afternoon slot. Same perch as the morning
// group: Klay at the right edge looking back at the content, so every frame
// faces left and every prop sits on his left.
const NAMES = ['push-card', 'flow', 'progress']
const KX = 32 // Klay's rest x on the shared 56×28 dashboard canvas
const width = (art) => Math.max(...art.map((r) => r.length))

describe('klay dashAfternoon scenes', () => {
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

    // The dashboard slot is 112×56 at px 2 with exactly 16px clearance to the
    // greeting: every dashboard scene shares the morning canvas, no headroom.
    it(`${n} is 56×28, the shared dashboard canvas`, () => {
      expect([ANIMATIONS[n].w, ANIMATIONS[n].h]).toEqual([56, 28])
    })
  }

  it("push-card's act frames lean: Klay x shifts toward the card", () => {
    const acts = ANIMATIONS['push-card'].frames.filter((f) => f.beat === 'act')
    const leans = acts.filter((f) => f.klay.x < KX)
    expect(leans.length).toBeGreaterThanOrEqual(2)
    // in the push itself the card is right up against his front edge
    const touching = leans.filter((f) => (f.layers ?? []).some((l) => l.x + width(l.art) === f.klay.x))
    expect(touching.length).toBeGreaterThanOrEqual(2)
    // and he never leans away from it
    for (const f of ANIMATIONS['push-card'].frames) expect(f.klay.x).toBeLessThanOrEqual(KX)
  })

  it('matches the morning canvas, so the slot never changes size', () => {
    const sizes = [...NAMES, 'sweep'].map((n) => `${ANIMATIONS[n].w}x${ANIMATIONS[n].h}`)
    expect(new Set(sizes).size).toBe(1)
  })
})
