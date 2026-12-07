import { describe, it, expect } from 'vitest'
import { ANIMATIONS, UPSELL_REST, UPSELL_CANVAS } from '../components/klay/klayAnimations'
import { LIVE_ANIMATIONS } from '../components/klay/scenes'
import { placeholder } from '../components/klay/scenes/placeholder'
import { KLAY_W, KLAY_H } from '../components/klay/engine'

const BEATS = ['hold', 'blink', 'act']

describe('registry shape (bible-Klay format)', () => {
  it('registers exactly the live names plus idle', () => {
    expect(Object.keys(ANIMATIONS).sort()).toEqual([...LIVE_ANIMATIONS, 'idle'].sort())
  })

  it.each(Object.keys(ANIMATIONS))('%s: fixed canvas that fits Klay, valid frames', (name) => {
    const anim = ANIMATIONS[name]
    expect(anim.w).toBeGreaterThanOrEqual(KLAY_W)
    expect(anim.h).toBeGreaterThanOrEqual(KLAY_H)
    expect(anim.frames.length).toBeGreaterThanOrEqual(1)
    for (const f of anim.frames) {
      expect(f.ms).toBeGreaterThan(0)
      expect(BEATS).toContain(f.beat)
      if (f.klay) {
        expect(f.klay.pose).toHaveLength(KLAY_H)
        for (const row of f.klay.pose) expect(row).toHaveLength(KLAY_W)
      }
    }
  })

  it('idle is real (not a placeholder) and has more than one frame', () => {
    expect(ANIMATIONS.idle.placeholder).toBeUndefined()
    expect(ANIMATIONS.idle.frames.length).toBeGreaterThan(1)
  })
})

describe('placeholder()', () => {
  it('is a single hold frame of Klay on a 24×28 canvas, marked placeholder', () => {
    const p = placeholder('x')
    expect(p).toMatchObject({ w: 24, h: 28, placeholder: true })
    expect(p.frames).toHaveLength(1)
    expect(p.frames[0]).toMatchObject({ beat: 'hold', klay: { x: 0 } })
  })
})

describe('upsell placeholders', () => {
  it('UPSELL_CANVAS fits Klay', () => {
    expect(UPSELL_CANVAS.w).toBeGreaterThanOrEqual(KLAY_W)
    expect(UPSELL_CANVAS.h).toBeGreaterThanOrEqual(KLAY_H)
  })

  it('UPSELL_REST has a layer array per station', () => {
    expect(Object.keys(UPSELL_REST).sort()).toEqual(['agentic', 'chat', 'tools'])
    for (const layers of Object.values(UPSELL_REST)) expect(Array.isArray(layers)).toBe(true)
  })
})
