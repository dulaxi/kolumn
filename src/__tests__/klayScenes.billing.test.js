import { describe, it, expect } from 'vitest'
import { ANIMATIONS } from '../components/klay/scenes/index'
import { BASE, SPROUT_NUB, SPROUT_STEM, SPROUT_BUD, SPROUT_POP } from '../components/klay/poses'
import { KLAY_H } from '../components/klay/engine'
import { mushroom, dbl } from '../components/klay/scenes/mushroom'
import { BIG, SMALL } from '../components/klay/scenes/billing'
import { MUSH } from '../components/klay/scenes/empty'

// Klay's eye rows end at pose row 18 (rows 12–17 hold the eyes, 18+ the
// body below them): Pro's sparkles must end above that, beside his head.
const BELOW_EYES_ROW = 18

// Task 11 — billing group: the plan badges in Settings › Billing. One-shots:
// one action pass, then a living rest (runtime blinks) on `playOnce.restFrom`.
const NAMES = ['tier-free', 'tier-pro', 'tier-team']
const only = (rows, chars) => rows.every((r) => [...r].every((c) => c === '.' || chars.includes(c)))
const rest = (a) => a.frames[a.playOnce.restFrom]
const size = (art) => [Math.max(...art.map((r) => r.length)), art.length]
// mean eye column vs the middle of the eye row's solid span
const gaze = (art) => {
  const row = art.find((r) => r.includes('k'))
  const eyes = [...row].flatMap((c, i) => (c === 'k' ? [i] : []))
  const solid = [...row].flatMap((c, i) => (c !== '.' ? [i] : []))
  return eyes.reduce((a, b) => a + b, 0) / eyes.length - (solid[0] + solid.at(-1)) / 2
}

describe('klay billing scenes', () => {
  for (const n of NAMES) {
    it(`${n} is registered and plays once`, () => {
      const a = ANIMATIONS[n]
      expect(a).toBeDefined()
      expect(a.playOnce).toBeDefined()
      expect(a.playOnce.restFrom).toBeGreaterThan(0)
      expect(a.playOnce.restFrom).toBeLessThan(a.frames.length)
      expect(a.playOnce.blinkEveryMs).toEqual([4000, 6000])
    })
  }

  it('all three share one canvas and one Klay spot, so switching plans never shifts the layout', () => {
    const [a, ...others] = NAMES.map((n) => ANIMATIONS[n])
    for (const b of others) expect([b.w, b.h]).toEqual([a.w, a.h])
    const xs = new Set(NAMES.flatMap((n) => ANIMATIONS[n].frames.map((f) => f.klay.x)))
    expect(xs.size).toBe(1)
  })

  it('every frame keeps the default three-quarter-right facing', () => {
    for (const n of NAMES) for (const f of ANIMATIONS[n].frames) expect(f.klay.facing).toBeUndefined()
  })

  it('tier-free plays the bible SPROUT_* sequence in order and rests sprout-up', () => {
    const poses = ANIMATIONS['tier-free'].frames.map((f) => f.klay.pose)
    const at = [SPROUT_NUB, SPROUT_STEM, SPROUT_BUD, SPROUT_POP].map((p) => poses.indexOf(p))
    for (const i of at) expect(i).toBeGreaterThanOrEqual(0)
    expect([...at].sort((x, y) => x - y)).toEqual(at)
    // starts bald: no plant pixels in the first frame
    expect(poses[0].some((r) => /[loO]/.test(r))).toBe(false)
    expect(rest(ANIMATIONS['tier-free']).klay.pose).toBe(BASE)
  })

  it('tier-pro celebrates with honey sparkles beside his head (never shock, no hearts) and keeps some at rest', () => {
    const pro = ANIMATIONS['tier-pro']
    for (const f of pro.frames) {
      expect(f.klay.pose.some((r) => r.includes('r'))).toBe(false)
      // eyes never wider than 2 (shock doubles them)
      for (const r of f.klay.pose) expect(/k{3,}/.test(r)).toBe(false)
      for (const l of f.layers ?? []) expect(only(l.art, 'h')).toBe(true)
    }
    const r = rest(pro)
    expect(r.klay.pose).toBe(BASE)
    expect(r.layers?.length).toBeGreaterThanOrEqual(1)
    // beside his head on his facing side: right of his sprout, above his feet
    for (const l of r.layers) {
      expect(l.x).toBeGreaterThanOrEqual(r.klay.x + 20)
      expect(l.y + l.art.length).toBeLessThanOrEqual(pro.h - KLAY_H + BELOW_EYES_ROW)
    }
  })

  it('tier-team rests flanked by two mushrooms (big ≈ 18×16, small ≈ 14×12), both facing Klay', () => {
    const team = ANIMATIONS['tier-team']
    const r = rest(team)
    expect(r.layers).toHaveLength(2)
    for (const l of r.layers) {
      expect(l.eyes).toBe(true)
      expect(only(l.art, 'cCSk')).toBe(true)
      expect(l.y + l.art.length).toBe(team.h) // stands on the floor
    }
    const [left, right] = [...r.layers].sort((a, b) => a.x - b.x)
    const sizes = [size(left.art), size(right.art)].sort((a, b) => b[0] * b[1] - a[0] * a[1])
    expect(sizes).toEqual([[18, 16], [14, 12]])
    // flanking: one fully left of Klay, one fully right
    expect(left.x + size(left.art)[0]).toBeLessThanOrEqual(r.klay.x)
    expect(right.x).toBeGreaterThanOrEqual(r.klay.x + 24)
    // facing him: the left one looks right, the right one looks left
    expect(gaze(left.art)).toBeGreaterThan(0)
    expect(gaze(right.art)).toBeLessThan(0)
    // they arrive in the action pass: the first frame is Klay alone
    expect(team.frames[0].layers ?? []).toHaveLength(0)
  })

  it('every mushroom layer in tier-team is eyes:true and in mushroom colours only', () => {
    for (const f of ANIMATIONS['tier-team'].frames)
      for (const l of f.layers ?? []) {
        expect(l.eyes).toBe(true)
        expect(only(l.art, 'cCSk')).toBe(true)
      }
  })

  it("tier-team's teammate blink is tagged 'blink': Klay's eyes open, the small mushroom's shut", () => {
    const team = ANIMATIONS['tier-team']
    const blinks = team.frames.filter((f) => f.beat === 'blink')
    expect(blinks).toHaveLength(1)
    const [f] = blinks
    expect(f.klay.pose).toBe(BASE)
    expect(f.layers.filter((l) => !l.art.some((r) => r.includes('k')))).toHaveLength(1)
  })
})

describe('the shared mushroom (duo + tier-team)', () => {
  it('doubles the logical grid to 2×2 fine cells', () => {
    expect(dbl(['cC'])).toEqual(['ccCC', 'ccCC'])
  })

  it('edges stem cream in mist beside transparency and on the soles; the cap is untouched', () => {
    const m = mushroom(['.c.', 'ccc'], ['.C.', '.C.'])
    expect(m.slice(0, 4)).toEqual(['..cc..', '..cc..', 'cccccc', 'cccccc'])
    expect(m.slice(4)).toEqual(['..SS..', '..SS..', '..SS..', '..SS..'])
    expect(mushroom(['ccc'], ['CCC', 'CCC']).slice(2)).toEqual(['SCCCCS', 'SCCCCS', 'SCCCCS', 'SSSSSS'])
  })

  it('both scenes build their mushrooms with it: same palette, same edge grammar', () => {
    for (const art of [MUSH, BIG, SMALL]) {
      expect(art.every((r) => /^[.cCSk]+$/.test(r))).toBe(true)
      expect(art.at(-1).replace(/\./g, '')).toMatch(/^S+$/) // soles are mist
    }
  })
})
