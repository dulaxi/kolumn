import { describe, it, expect } from 'vitest'
import { ANIMATIONS } from '../components/klay/scenes/index'
import { SLEEP_EX, SLEEP_IN, SLEEP_IN_Z, SLEEP_EX_Z } from '../components/klay/poses'
import { shut } from '../components/klay/engine'
import { insetEyes } from '../components/klay/scenes/helpers'
import { honeyZ } from '../components/klay/scenes/dashNight'

// Task 10 — dashNight group: `lamplight`, `night-focus`, `moonsleep`, one
// picked per visit for the Dashboard's night slot — the last dashboard group.
// Same perch as morning/afternoon/evening: Klay at the right edge looking
// back at the content, so every frame faces left and every prop layer sits
// on his left. (moonsleep's Z is part of the bible SLEEP_*_Z poses, not a
// layer: it travels with Klay and never flips, bible §5.)
const NAMES = ['lamplight', 'night-focus', 'moonsleep']
const width = (art) => Math.max(...art.map((r) => r.length))
const SLEEPS = [SLEEP_EX, SLEEP_IN, SLEEP_IN_Z, SLEEP_EX_Z]
const same = (a, b) => a.length === b.length && a.every((r, i) => r === b[i])
// Rows above the eyes: sprout, stem and Z — what identifies a pose.
const top = (p) => p.slice(0, 14)
// The honey Z: honey in the top 8 rows (the Z's own rows; no `w` survives).
const hasZ = (p) => p.slice(0, 8).some((r) => /h/.test(r))

describe('klay dashNight scenes', () => {
  for (const n of NAMES) {
    it(`${n} is registered`, () => {
      expect(ANIMATIONS[n]).toBeDefined()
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
    // greeting: moon, glow, stars and Z all fit the shared canvas, no headroom.
    it(`${n} is 56×28, the shared dashboard canvas`, () => {
      expect([ANIMATIONS[n].w, ANIMATIONS[n].h]).toEqual([56, 28])
    })
  }

  it('lamplight: the lamp is lit (a honey layer)', () => {
    const layers = ANIMATIONS.lamplight.frames.flatMap((f) => f.layers ?? [])
    expect(layers.some((l) => l.art.some((r) => r.includes('h')))).toBe(true)
  })

  it('moonsleep: every frame is a bible SLEEP_* pose', () => {
    for (const f of ANIMATIONS.moonsleep.frames)
      expect(SLEEPS.some((s) => same(top(f.klay.pose), top(honeyZ(s))))).toBe(true)
  })

  it('moonsleep: its held sleep uses shut() eyes, the whole bible sleep cycle', () => {
    const held = SLEEPS.map((s) => honeyZ(insetEyes(shut(s))))
    const shutFrames = ANIMATIONS.moonsleep.frames.filter((f) => f.beat === 'hold' && held.some((p) => same(p, f.klay.pose)))
    for (const p of held) expect(shutFrames.some((f) => same(f.klay.pose, p))).toBe(true)
    const total = ANIMATIONS.moonsleep.frames.reduce((t, f) => t + f.ms, 0)
    const asleep = shutFrames.reduce((t, f) => t + f.ms, 0)
    expect(asleep / total).toBeGreaterThan(0.8)
  })

  // Owner, 2026-12-08: the bible's white-FX Z vanished on the light page, so
  // it is honey in this scene; Klay's own pixels are untouched.
  it('moonsleep: no white FX `w` remains; the Z is honey', () => {
    for (const f of ANIMATIONS.moonsleep.frames) {
      expect(f.klay.pose.some((r) => r.includes('w'))).toBe(false)
      for (const l of f.layers ?? []) expect(l.art.some((r) => r.includes('w'))).toBe(false)
    }
    const zFrames = ANIMATIONS.moonsleep.frames.filter((f) => hasZ(f.klay.pose))
    expect(zFrames.length).toBeGreaterThan(0)
    for (const f of zFrames) expect(f.klay.pose.slice(14).join('')).not.toMatch(/h/)
  })

  it('honeyZ only recolours the top 8 rows, and never a row with body pixels', () => {
    const p = ['ww..', 'mw..', ...Array(6).fill('....'), 'ww..', 'ww..']
    expect(honeyZ(p)).toEqual(['hh..', 'mw..', ...Array(6).fill('....'), 'ww..', 'ww..'])
  })

  it('moonsleep: the moon hangs in the upper left', () => {
    const f0 = ANIMATIONS.moonsleep.frames[0]
    expect(f0.layers.some((l) => l.x < 16 && l.y < 6 && l.art.some((r) => r.includes('C')))).toBe(true)
  })

  it('matches the other dashboard canvases, so the slot never changes size', () => {
    const sizes = [...NAMES, 'sweep', 'push-card', 'checklist'].map((n) => `${ANIMATIONS[n].w}x${ANIMATIONS[n].h}`)
    expect(new Set(sizes).size).toBe(1)
  })
})
