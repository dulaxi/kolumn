import { describe, it, expect } from 'vitest'
import { ANIMATIONS } from '../components/klay/scenes/index'
import { BASE, SINK, LOOK_L, LOOK_R } from '../components/klay/poses'
import { blink } from '../components/klay/engine'

// Task 5 — lost group: `look`, shown on not-found states.
describe('klay lost scenes', () => {
  const look = ANIMATIONS.look

  it('look is registered and is not a placeholder', () => {
    expect(look).toBeDefined()
    expect(look.placeholder).toBeUndefined()
  })

  it('look glances both ways: uses LOOK_L and LOOK_R (front eye inset off the edge)', async () => {
    const { LOOK_R_IN, insetEyes } = await import('../components/klay/scenes/lost')
    const poses = look.frames.map((f) => f.klay.pose)
    expect(poses).toContain(LOOK_L)
    expect(LOOK_R_IN).toEqual(insetEyes(LOOK_R))
    expect(poses).toContain(LOOK_R_IN)
  })

  it('insetEyes moves only an edge eye, one logical pixel in, same size', async () => {
    const { insetEyes } = await import('../components/klay/scenes/lost')
    expect(insetEyes(['..mmkkmmmmkk'])).toEqual(['..mmkkmmkkmm'])
    expect(insetEyes(['kkmmmmkkmm..'])).toEqual(['mmkkmmkkmm..'])
    expect(insetEyes(BASE)).toEqual(BASE) // BASE eyes already sit inside
    expect(insetEyes(LOOK_L)).toEqual(LOOK_L)
  })

  it('look blinks once or twice, eyeless', () => {
    const blinks = look.frames.filter((f) => f.beat === 'blink')
    expect(blinks.length).toBeGreaterThanOrEqual(1)
    expect(blinks.length).toBeLessThanOrEqual(2)
    for (const f of blinks) expect(f.klay.pose).toEqual(blink(f.klay.pose))
  })

  it('look keeps the default facing and starts still', () => {
    for (const f of look.frames) expect(f.klay.facing).toBeUndefined()
    expect(look.frames[0].klay.pose).toBe(BASE)
    expect(look.frames[0].beat).toBe('hold')
  })

  it('the "?" appears after the opening holds, never on the opening frame', async () => {
    const { QUERY } = await import('../components/klay/scenes/lost')
    const hasQ = (f) => (f.layers ?? []).some((l) => l.art === QUERY)
    expect(hasQ(look.frames[0])).toBe(false)
    expect(look.frames.some(hasQ)).toBe(true)
    const first = look.frames.findIndex(hasQ)
    const { LOOK_R_IN } = await import('../components/klay/scenes/lost')
    const firstLookR = look.frames.findIndex((f) => f.klay.pose === LOOK_R_IN)
    expect(first).toBeGreaterThan(firstLookR) // after the fake-out dart
    expect(hasQ(look.frames[look.frames.length - 1])).toBe(true) // stays through the settle
    for (const row of QUERY) expect(row).toMatch(/^[.h]+$/) // honey only
  })

  it('dip() on BASE reproduces the bible SINK', async () => {
    const { dip } = await import('../components/klay/scenes/lost')
    expect(dip(BASE)).toEqual(SINK)
  })
})
