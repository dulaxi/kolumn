import { describe, it, expect } from 'vitest'
import { ANIMATIONS } from '../components/klay/scenes/index'
import { UPSELL_CANVAS, UPSELL_REST, boxOffset } from '../components/klay/scenes/upsell'
import { composeFrame, KLAY_W } from '../components/klay/engine'
import { WALK_L, WALK_R } from '../components/klay/poses'

// Task 12 — upsell group: the onboarding Pro tour. Klay scurries between
// three cards and performs converse → tick-sweep → handshake, each drawn
// bottom-centred in the UPSELL_CANVAS station box.
const NAMES = ['tick-sweep', 'handshake', 'scurry']
const STOPS = { chat: 'converse', agentic: 'tick-sweep', tools: 'handshake' }
const has = (rows, ch) => rows.some((r) => r.includes(ch))

describe('klay upsell scenes', () => {
  for (const n of NAMES) {
    it(`${n} is registered and not a placeholder`, () => {
      expect(ANIMATIONS[n]).toBeDefined()
      expect(ANIMATIONS[n].placeholder).toBeUndefined()
    })
  }

  it('scurry is the bible walk: WALK_L / WALK_R, 2 × 150 ms', () => {
    const { frames } = ANIMATIONS.scurry
    expect(frames.map((f) => f.klay.pose)).toEqual([WALK_L, WALK_R])
    expect(frames.map((f) => f.ms)).toEqual([150, 150])
  })

  it('UPSELL_CANVAS covers every upsell scene, each centring to whole pixels', () => {
    for (const n of [...Object.values(STOPS), 'scurry']) {
      const a = ANIMATIONS[n]
      expect(a.w, n).toBeLessThanOrEqual(UPSELL_CANVAS.w)
      expect(a.h, n).toBeLessThanOrEqual(UPSELL_CANVAS.h)
      expect((UPSELL_CANVAS.w - a.w) % 2, `${n} centres on a half pixel`).toBe(0)
    }
  })

  it('Klay stands on one spot in the box at every stop and on the walk, so arrivals never jump', () => {
    const spot = (n, f) => boxOffset(ANIMATIONS[n]).x + f.klay.x
    const walkX = spot('scurry', ANIMATIONS.scurry.frames[0])
    expect(walkX).toBe((UPSELL_CANVAS.w - KLAY_W) / 2)
    for (const n of Object.values(STOPS)) {
      const a = ANIMATIONS[n]
      expect(spot(n, a.frames[0]), `${n} arrives`).toBe(walkX)
      expect(spot(n, a.frames.at(-1)), `${n} leaves`).toBe(walkX)
      expect(a.frames.at(-1).klay.lift ?? 0).toBe(0)
    }
  })

  it('every upsell frame keeps the default three-quarter-right facing', () => {
    for (const n of [...NAMES, 'converse']) for (const f of ANIMATIONS[n].frames) expect(f.klay.facing).toBeUndefined()
  })

  // Ported from the old klayAnimations suite. Static (KlayStatic, resting)
  // and animated (KlayJourney, performing) renders share one station box —
  // the crossfade between them is only pixel-invisible if each rest prop is
  // exactly the scene's first frame minus Klay, placed where the box draws it.
  it('resting props sit exactly where their scenes draw them', () => {
    for (const [stop, n] of Object.entries(STOPS)) {
      const a = ANIMATIONS[n]
      const { x: ox, y: oy } = boxOffset(a)
      const scene = composeFrame(a, { klay: null, layers: a.frames[0].layers ?? [] })
      const inBox = Array.from({ length: UPSELL_CANVAS.h }, (_, y) =>
        Array.from({ length: UPSELL_CANVAS.w }, (_, x) => scene[y - oy]?.[x - ox] ?? '.').join('')
      )
      expect(composeFrame(UPSELL_CANVAS, { klay: null, layers: UPSELL_REST[stop] }), stop).toEqual(inBox)
    }
  })

  it('tick-sweep: three empty boxes at arrival, ticked in quick succession, ending all checked', () => {
    const { frames } = ANIMATIONS['tick-sweep']
    const ticks = frames.map((f) => (f.layers ?? []).filter((l) => l.tick).length)
    expect(ticks[0]).toBe(0)
    expect(ticks.at(-1)).toBe(3)
    for (let i = 1; i < ticks.length; i++) expect(ticks[i]).toBeGreaterThanOrEqual(ticks[i - 1])
    // each tick lands on an `act` beat, all three within 800 ms
    const landed = []
    let t = 0
    frames.forEach((f, i) => {
      if (ticks[i] > (ticks[i - 1] ?? 0)) { expect(f.beat).toBe('act'); landed.push(t) }
      t += f.ms
    })
    expect(landed).toHaveLength(3)
    expect(landed[2] - landed[0]).toBeLessThanOrEqual(800)
    // ticks are lime/olive, the list is cream with an edge
    for (const f of frames) for (const l of f.layers ?? []) if (l.tick) expect(l.art.every((r) => /^[.lo]*$/.test(r))).toBe(true)
  })

  it('handshake: two nodes, then a link snaps between them with a honey spark', () => {
    const { frames } = ANIMATIONS.handshake
    const kinds = (f) => (f.layers ?? []).map((l) => l.part)
    expect(kinds(frames[0]).filter((k) => k === 'node')).toHaveLength(2)
    expect(kinds(frames[0])).not.toContain('link')
    const snap = frames.findIndex((f) => kinds(f).includes('link'))
    expect(snap).toBeGreaterThan(0)
    expect(frames[snap].beat).toBe('act')
    const spark = frames[snap].layers.find((l) => l.part === 'spark')
    expect(spark).toBeDefined()
    expect(spark.art.every((r) => /^[.h]*$/.test(r))).toBe(true)
    // the two nodes differ in colour: honey and blueprint blue
    const nodes = frames[0].layers.filter((l) => l.part === 'node')
    expect(nodes.some((l) => has(l.art, 'h'))).toBe(true)
    expect(nodes.some((l) => has(l.art, 'u'))).toBe(true)
    expect(kinds(frames.at(-1))).toContain('link')
  })
})
