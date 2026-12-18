import { describe, it, expect } from 'vitest'
import { PROFILE_COLORS } from '../constants/colors'
import { STYLE_IDS } from '../components/ui/profilePicture/styles'
import {
  SEED_LIMIT, initialOf, rollPicture, isPicture,
  DEFAULT_PROFILE_COLOR, needsTeammateColour, randomTeammateColour,
} from '../lib/profilePicture'

const seeded = (s = 1) => () => {
  s = (s * 1664525 + 1013904223) % 4294967296
  return s / 4294967296
}
// Forces the first draw (the style) to land on one id.
const forceStyle = (id) => {
  const r = seeded(7)
  let first = true
  return () => {
    if (first) { first = false; return (STYLE_IDS.indexOf(id) + 0.5) / STYLE_IDS.length }
    return r()
  }
}

describe('rollPicture', () => {
  it('never repeats the current style and reaches all others', () => {
    const random = seeded(3)
    const seen = new Set()
    for (let i = 0; i < 2000; i++) {
      const p = rollPicture({ current: { style: '9', seed: 1, colour: 'Lime' }, random })
      expect(p.style).not.toBe('9')
      expect(isPicture(p)).toBe(true)
      seen.add(p.style)
    }
    expect(seen.size).toBe(32)
  })

  it('aligns the Monogram seed to the name initial', () => {
    expect(rollPicture({ displayName: 'Sam', random: forceStyle('15') }).seed % 26).toBe(18)
    expect(rollPicture({ displayName: 'Élan', random: forceStyle('15') }).seed % 26).toBe(4)
    for (const name of ['', '123', '🙂', undefined]) {
      const p = rollPicture({ displayName: name, random: forceStyle('15') })
      expect(p.style).toBe('15')
      expect(isPicture(p)).toBe(true)
    }
  })

  it('keeps the aligned seed under the limit', () => {
    const base = forceStyle('15')
    let first = true
    const random = () => (first ? ((first = false), base()) : 0.99999)
    const p = rollPicture({ displayName: 'Z', random })
    expect(p.style).toBe('15')
    expect(p.seed).toBeLessThan(SEED_LIMIT)
    expect(p.seed % 26).toBe(25)
  })

  it('gives up after 50 attempts', () => {
    let calls = 0
    rollPicture({ random: seeded(4), isAcceptable: () => { calls++; return false } })
    expect(calls).toBe(50)
  })

  it('rolls again when a picture is not acceptable', () => {
    const random = seeded(5)
    for (let i = 0; i < 500; i++) {
      expect(rollPicture({ random, isAcceptable: (p) => p.style !== '29' }).style).not.toBe('29')
    }
  })

  it('still returns a valid picture when nothing is acceptable', () => {
    const p = rollPicture({ current: { style: '9', seed: 1, colour: 'Lime' }, random: seeded(9), isAcceptable: () => false })
    expect(isPicture(p)).toBe(true)
    expect(p.style).not.toBe('9')
  })
})

describe('initialOf / isPicture', () => {
  it('reads the first letter', () => {
    expect(initialOf('sam')).toBe('S')
    expect(initialOf('Élan')).toBe('E')
    expect(initialOf('1x')).toBeNull()
    expect(initialOf('')).toBeNull()
    expect(initialOf(undefined)).toBeNull()
  })
  it('folds letters NFD cannot strip', () => {
    expect(initialOf('Łukasz')).toBe('L')
    expect(initialOf('łucja')).toBe('L')
    expect(initialOf('Øystein')).toBe('O')
    expect(initialOf('ørn')).toBe('O')
    expect(initialOf('Đorđe')).toBe('D')
    expect(initialOf('đuro')).toBe('D')
    expect(initialOf('Æsa')).toBe('A')
    expect(initialOf('æsir')).toBe('A')
    expect(initialOf('Œdipe')).toBe('O')
    expect(initialOf('œuvre')).toBe('O')
    expect(initialOf('ßa')).toBe('S')
  })
  it('rejects pictures the app cannot draw', () => {
    expect(isPicture({ style: '9', seed: 5, colour: 'Lime' })).toBe(true)
    expect(isPicture({ style: 'zz', seed: 5, colour: 'Lime' })).toBe(false)
    expect(isPicture({ style: '9', seed: 5, colour: 'Teal' })).toBe(false)
    expect(isPicture({ style: '9', seed: 1.5, colour: 'Lime' })).toBe(false)
    expect(isPicture({ style: '9', seed: SEED_LIMIT, colour: 'Lime' })).toBe(false)
    expect(isPicture(null)).toBe(false)
  })
})

describe('teammate colour', () => {
  it('flags unset and default colours', () => {
    expect(DEFAULT_PROFILE_COLOR).toBe('bg-[#7EB8DA]')
    for (const c of [null, '', 'bg-[#7EB8DA]']) expect(needsTeammateColour(c)).toBe(true)
    expect(needsTeammateColour(PROFILE_COLORS[0].value)).toBe(false)
  })
  it('picks from PROFILE_COLORS', () => {
    const random = seeded(2)
    const values = PROFILE_COLORS.map((c) => c.value)
    for (let i = 0; i < 100; i++) expect(values).toContain(randomTeammateColour(random))
  })
})
