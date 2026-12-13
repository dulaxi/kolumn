import { describe, it, expect } from 'vitest'
import { ANIMATIONS } from '../components/klay/scenes/index'
import { UPSELL_CANVAS } from '../components/klay/scenes/upsell'

// Task 6 — empty group: `converse` (chat list, + upsell stop 1), `blueprint`
// (Builder), `duo` (Workspace).
const NAMES = ['converse', 'blueprint', 'duo', 'folder', 'pick', 'sent']
const only = (rows, chars) => rows.every((r) => [...r].every((c) => c === '.' || chars.includes(c)))

describe('klay empty scenes', () => {
  for (const n of NAMES) {
    it(`${n} is registered`, () => {
      expect(ANIMATIONS[n]).toBeDefined()
    })
  }

  it('converse has a bubble layer (his line) and a reply layer', async () => {
    const { BUBBLE, REPLY } = await import('../components/klay/scenes/empty')
    const arts = ANIMATIONS.converse.frames.flatMap((f) => (f.layers ?? []).map((l) => l.art))
    expect(arts.some((a) => BUBBLE.includes(a))).toBe(true)
    expect(arts.some((a) => REPLY.includes(a))).toBe(true)
    // his line comes first, the reply answers it
    const first = (set) => ANIMATIONS.converse.frames.findIndex((f) => (f.layers ?? []).some((l) => set.includes(l.art)))
    expect(first(BUBBLE)).toBeLessThan(first(REPLY))
  })

  it('UPSELL_CANVAS covers converse', () => {
    expect(UPSELL_CANVAS.w).toBeGreaterThanOrEqual(ANIMATIONS.converse.w)
    expect(UPSELL_CANVAS.h).toBeGreaterThanOrEqual(ANIMATIONS.converse.h)
  })

  it('blueprint ends with three column shapes in u/U', async () => {
    const { COLUMNS } = await import('../components/klay/scenes/empty')
    const last = ANIMATIONS.blueprint.frames.at(-1)
    expect(last.layers.map((l) => l.art)).toContain(COLUMNS)
    expect(only(COLUMNS, 'uU')).toBe(true)
    // the sheet's header row opens with exactly three U runs = three columns
    // (the last 4 columns are the roll at the sheet's edge)
    expect(COLUMNS.some((r) => /^u+(U+u+){3}$/.test(r.slice(0, -4)))).toBe(true)
  })

  it('duo has a mushroom (eyes:true, c C S k only) that enters from the right and faces Klay', async () => {
    const { MUSH, MUSH_X } = await import('../components/klay/scenes/empty')
    const frames = ANIMATIONS.duo.frames
    const mush = frames.flatMap((f, i) => (f.layers ?? []).map((l) => ({ l, i })))
    expect(mush.length).toBeGreaterThan(0)
    for (const { l } of mush) {
      expect(l.eyes).toBe(true)
      expect(only(l.art, 'cCSk')).toBe(true)
    }
    // enters from the right: its first appearance sits right of where it settles
    expect(mush[0].l.x).toBeGreaterThan(MUSH_X)
    expect(mush.some(({ l }) => l.art === MUSH && l.x === MUSH_X)).toBe(true)
    // faces Klay (who stands on its left): eyes sit left of the stem's middle
    const eyeRow = MUSH.find((r) => r.includes('k'))
    const eyes = [...eyeRow].flatMap((c, i) => (c === 'k' ? [i] : []))
    const stem = [...eyeRow].flatMap((c, i) => (c !== '.' ? [i] : []))
    const mid = (stem[0] + stem.at(-1)) / 2
    expect(eyes.reduce((a, b) => a + b, 0) / eyes.length).toBeLessThan(mid)
    // and Klay is on its left
    for (const { l, i } of mush) expect(frames[i].klay.x + 24).toBeLessThanOrEqual(l.x)
  })

  it('pick faces the sidebar (left) all through, hops toward it, and ends where it began', () => {
    const { frames } = ANIMATIONS.pick
    expect(frames.every((f) => f.klay.facing === 'left')).toBe(true)
    const xs = frames.map((f) => f.klay.x)
    expect(Math.min(...xs)).toBeLessThan(xs[0]) // a step toward the sidebar
    expect(xs.at(-1)).toBe(xs[0]) // no jump at the loop seam
    expect(frames.some((f) => (f.layers ?? []).length)).toBe(false) // no props
  })

  it('sent: the envelope leaves, a honey tick takes its place, and a fresh one returns for the seam', async () => {
    const { ENVELOPE, SENT_TICK } = await import('../components/klay/scenes/empty')
    const { frames } = ANIMATIONS.sent
    const hasEnv = (f) => (f.layers ?? []).some((l) => l.art.length === ENVELOPE.length && ENVELOPE[0].startsWith(l.art[0]))
    const hasTick = (f) => (f.layers ?? []).some((l) => l.art === SENT_TICK)
    expect(hasEnv(frames[0])).toBe(true)
    expect(hasEnv(frames.at(-1))).toBe(true)
    const firstTick = frames.findIndex(hasTick)
    expect(firstTick).toBeGreaterThan(0)
    expect(hasEnv(frames[firstTick])).toBe(false) // gone before the tick shows
    expect(only(SENT_TICK, 'hc')).toBe(true) // honey mark, copper underside
    expect(only(ENVELOPE, 'SCKh')).toBe(true) // cream edged in mist, no mauve
  })
})
