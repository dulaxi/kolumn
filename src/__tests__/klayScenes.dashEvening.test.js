import { describe, it, expect } from 'vitest'
import { ANIMATIONS } from '../components/klay/scenes/index'

// Task 9 — dashEvening group: `checklist`, `box-lid`, `last-move`, one picked
// per visit for the Dashboard's evening slot. Same perch as morning and
// afternoon: Klay at the right edge looking back at the content, so every
// frame faces left and every prop sits on his left.
const NAMES = ['checklist', 'box-lid', 'last-move']
const width = (art) => Math.max(...art.map((r) => r.length))
// Eye rows: 4 when open, 2 under droop() (bottom half kept), 0 in a blink.
const eyeRows = (pose) => pose.filter((r) => r.includes('k')).length

describe('klay dashEvening scenes', () => {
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

    // Evening winds down: each scene settles into a held, tired-eyed beat.
    it(`${n}: has a held droop (tired eyes) beat`, () => {
      const droopy = ANIMATIONS[n].frames.filter((f) => f.beat === 'hold' && eyeRows(f.klay.pose) === 2)
      expect(droopy.length).toBeGreaterThan(0)
    })
  }

  it('matches the morning canvas, so the slot never changes size', () => {
    const sizes = [...NAMES, 'sweep', 'push-card'].map((n) => `${ANIMATIONS[n].w}x${ANIMATIONS[n].h}`)
    expect(new Set(sizes).size).toBe(1)
  })
})
