import { describe, it, expect } from 'vitest'
import { PALETTE, blink, shock, shut, droop, front, mirror, composeFrame } from '../components/klay/engine.js'
import * as poses from '../components/klay/poses.js'

const { BASE } = poses

describe('klay engine', () => {
  it('palette matches the bible and app values exactly', () => {
    expect(PALETTE).toEqual({
      o: '#8BA32E', l: '#C2D64A', O: '#617023', m: '#A8969E', M: '#8F8088',
      k: '#1B1B18', w: '#EDEFE2', r: '#C2566E', d: '#33303B', b: '#5B8FD1', B: '#2E4F7A',
      C: '#FDFBF7', h: '#D4A843', c: '#C27A4A', s: '#E0DBD5', S: '#C4BFB8',
      K: '#5C5C57', u: '#1A5DBA', U: '#DCEBF9',
    })
  })

  it('blink removes every k and nothing else', () => {
    const b = blink(BASE)
    expect(b.join('')).not.toContain('k')
    const restored = b.map((row, y) => row.split('').map((c, x) => (BASE[y][x] === 'k' ? 'k' : c)).join(''))
    expect(restored).toEqual(BASE)
  })

  it('shock widens each eye outward, keeping the gap centred', () => {
    const f = front(BASE)
    const s = shock(f)
    const runs = row => [...row.matchAll(/k+/g)].map(m => [m.index, m.index + m[0].length - 1])
    const row = f.findIndex(r => r.includes('k'))
    const [a0, a1] = runs(f[row]), [b0, b1] = runs(s[row])
    expect(b0[1]).toBe(a0[1]) // left eye's inner side stays
    expect(b1[0]).toBe(a1[0]) // right eye's inner side stays
    expect(b0[0]).toBeLessThan(a0[0])
    expect(b1[1]).toBeGreaterThan(a1[1])
    expect(b1[0] - b0[1]).toBe(a1[0] - a0[1]) // gap unchanged
  })

  it('shut equals droop(shock(p))', () => {
    expect(shut(BASE)).toEqual(droop(shock(BASE)))
  })

  it('front drops the side plane but keeps the plant shading', () => {
    const f = front(BASE)
    expect(f.join('')).not.toContain('M')
    expect(f.slice(0, 12)).toEqual(BASE.slice(0, 12))
  })

  it('mirror flips Klay rows only', () => {
    const m = mirror(BASE)
    expect(m.slice(0, 12)).toEqual(BASE.slice(0, 12))
    expect(m[14]).toBe(BASE[14].split('').reverse().join(''))
  })

  it('composeFrame bottom-anchors Klay', () => {
    const out = composeFrame({ w: 40, h: 36 }, { klay: { pose: BASE, x: 8 } })
    expect(out).toHaveLength(36)
    expect(out.every(r => r.length === 40)).toBe(true)
    expect(out[35].slice(8, 32)).toBe(BASE[27])
    for (let y = 0; y < 8; y++) expect(out[y]).toBe('.'.repeat(40))
  })

  it('composeFrame honours lift', () => {
    const out = composeFrame({ w: 24, h: 30 }, { klay: { pose: BASE, x: 0, lift: 2 } })
    expect(out[27]).toBe(BASE[27])
    expect(out[29]).toBe('.'.repeat(24))
  })

  it('composeFrame draws layers over Klay and clips at the canvas edge', () => {
    const out = composeFrame(
      { w: 24, h: 28 },
      { klay: { pose: BASE, x: 0 }, layers: [{ art: ['CCC', 'C.C'], x: 22, y: 27 }, { art: ['hh'], x: -1, y: 0 }] },
    )
    expect(out[27].slice(22)).toBe('CC') // clipped at right edge
    expect(out[27][21]).toBe(BASE[27][21]) // '.' not drawn... col 21 untouched
    expect(out[0][0]).toBe('h') // clipped on the left
    expect(out[0]).toHaveLength(24)
  })

  it('every pose is 28 rows of 24 chars using only palette keys (o l O m M k, plus w and r for baked-in Z and heart glyphs)', () => {
    const names = Object.keys(poses)
    expect(names.length).toBe(28)
    for (const n of names) {
      expect(poses[n], n).toHaveLength(28)
      for (const row of poses[n]) {
        expect(row, n).toHaveLength(24)
        expect(row, n).toMatch(/^[.olOmMkwr]+$/)
      }
    }
  })
})
