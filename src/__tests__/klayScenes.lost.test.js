import { describe, it, expect } from 'vitest'
import { ANIMATIONS } from '../components/klay/scenes/index'
import { BASE, SINK, LOOK_L, LOOK_R } from '../components/klay/poses'
import { blink } from '../components/klay/engine'
import { QUERY } from '../components/klay/scenes/lost'
import { dip, insetEyes, LOOK_R_IN } from '../components/klay/scenes/helpers'

// Task 5 — lost group: `look`, shown on not-found states.
describe('klay lost scenes', () => {
  const look = ANIMATIONS.look

  it('look is registered', () => {
    expect(look).toBeDefined()
  })

  it('look glances both ways: uses LOOK_L and LOOK_R (front eye inset off the edge)', () => {
    const poses = look.frames.map((f) => f.klay.pose)
    expect(poses).toContain(LOOK_L)
    expect(LOOK_R_IN).toEqual(insetEyes(LOOK_R))
    expect(poses).toContain(LOOK_R_IN)
  })

  it('insetEyes moves only an edge eye, one logical pixel in, same size', () => {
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

  it('the "?" appears after the opening holds, never on the opening frame', () => {
    const hasQ = (f) => (f.layers ?? []).some((l) => l.art === QUERY)
    expect(hasQ(look.frames[0])).toBe(false)
    expect(look.frames.some(hasQ)).toBe(true)
    const first = look.frames.findIndex(hasQ)
    // The fake-out: a quick LOOK_R_IN dart, then straight back to BASE. The
    // "?" waits for the real look after it: the dip-and-peer (dip(LOOK_R_IN))
    // and the held LOOK_R_IN — never during the dart itself.
    const dart = look.frames.findIndex((f) => f.klay.pose === LOOK_R_IN)
    expect(look.frames[dart].beat).toBe('act')
    expect(look.frames[dart + 1].klay.pose).toBe(BASE)
    const peer = look.frames.findIndex((f, i) => i > dart && f.klay.pose.join() === dip(LOOK_R_IN).join())
    expect(peer).toBeGreaterThan(dart + 1)
    expect(first).toBeGreaterThan(peer)
    expect(look.frames[first].klay.pose).toBe(LOOK_R_IN)
    expect(hasQ(look.frames[look.frames.length - 1])).toBe(true) // stays through the settle
    for (const row of QUERY) expect(row).toMatch(/^[.h]+$/) // honey only
  })

  it('dip() on BASE reproduces the bible SINK', () => {
    expect(dip(BASE)).toEqual(SINK)
  })
})
