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

  it('look glances both ways: uses LOOK_L and LOOK_R', () => {
    const poses = look.frames.map((f) => f.klay.pose)
    expect(poses).toContain(LOOK_L)
    expect(poses).toContain(LOOK_R)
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

  it('dip() on BASE reproduces the bible SINK', async () => {
    const { dip } = await import('../components/klay/scenes/lost')
    expect(dip(BASE)).toEqual(SINK)
  })
})
