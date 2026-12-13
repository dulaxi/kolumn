import { describe, test, expect } from 'vitest'

import {
  LABEL_COLORS,
  LABEL_COLORS_LIGHT,
  COLOR_DOT_CLASSES,
  PRIORITY_OPTIONS,
  PROFILE_COLORS,
  DOT_COLORS,
  EVENT_ACCENT,
} from '../constants/colors'
import * as colors from '../constants/colors'

// ─────────────────────────────────────────────
// LABEL_COLORS
// ─────────────────────────────────────────────
describe('LABEL_COLORS', () => {
  test('contains exactly 8 label color names', () => {
    expect(LABEL_COLORS).toHaveLength(8)
  })

  test('contains the expected color names', () => {
    expect(LABEL_COLORS).toEqual(['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'gray'])
  })
})

// ─────────────────────────────────────────────
// COLOR_DOT_CLASSES
// ─────────────────────────────────────────────
describe('COLOR_DOT_CLASSES', () => {
  test('has a Tailwind class for every label color', () => {
    for (const color of LABEL_COLORS) {
      expect(COLOR_DOT_CLASSES).toHaveProperty(color)
      // Accept hex or var(--token) syntax, with optional /alpha suffix
      expect(COLOR_DOT_CLASSES[color]).toMatch(/^bg-\[(#[A-Fa-f0-9]{6}|var\(--[a-z-]+\))\](\/\d+)?$/)
    }
  })

  test('has no extra keys beyond label colors and their light variants', () => {
    expect(Object.keys(COLOR_DOT_CLASSES).sort()).toEqual(
      [...LABEL_COLORS, ...LABEL_COLORS_LIGHT].sort()
    )
  })
})

// ─────────────────────────────────────────────
// PRIORITY_OPTIONS
// ─────────────────────────────────────────────
describe('PRIORITY_OPTIONS', () => {
  test('has 3 priority levels', () => {
    expect(PRIORITY_OPTIONS).toHaveLength(3)
  })

  test('each option has value, label, and dot keys', () => {
    for (const opt of PRIORITY_OPTIONS) {
      expect(opt).toHaveProperty('value')
      expect(opt).toHaveProperty('label')
      expect(opt).toHaveProperty('dot')
    }
  })

  test('contains low, medium, high in order', () => {
    expect(PRIORITY_OPTIONS.map((o) => o.value)).toEqual(['low', 'medium', 'high'])
  })
})

// ─────────────────────────────────────────────
// PROFILE_COLORS
// ─────────────────────────────────────────────
describe('PROFILE_COLORS', () => {
  test('has at least 6 profile colors', () => {
    expect(PROFILE_COLORS.length).toBeGreaterThanOrEqual(6)
  })

  test('each entry has value (Tailwind class) and hex', () => {
    for (const c of PROFILE_COLORS) {
      expect(c).toHaveProperty('value')
      expect(c).toHaveProperty('hex')
      expect(c.value).toMatch(/^bg-\[#[A-Fa-f0-9]{6}\]$/)
      expect(c.hex).toMatch(/^#[A-Fa-f0-9]{6}$/)
    }
  })
})

// ─────────────────────────────────────────────
// Chart segment palettes (deleted, owner pick 43, 2026-12-10)
// ─────────────────────────────────────────────
describe('chart segment palettes', () => {
  test('are gone: no chart renders them', () => {
    expect(colors).not.toHaveProperty('SEGMENT_COLORS')
    expect(colors).not.toHaveProperty('getSegmentColors')
  })
})

// ─────────────────────────────────────────────
// DOT_COLORS & EVENT_ACCENT (calendar)
// ─────────────────────────────────────────────
describe('DOT_COLORS', () => {
  test('has entries for low, medium, high', () => {
    expect(DOT_COLORS).toHaveProperty('low')
    expect(DOT_COLORS).toHaveProperty('medium')
    expect(DOT_COLORS).toHaveProperty('high')
  })
})

describe('EVENT_ACCENT', () => {
  test('has border-l classes for low, medium, high', () => {
    for (const key of ['low', 'medium', 'high']) {
      expect(EVENT_ACCENT[key]).toMatch(/^border-l-\[(#[A-Fa-f0-9]{6}|var\(--[a-z-]+\))\]$/)
    }
  })
})

describe('resolveWorkspaceColorName', () => {
  test('names the colour resolveWorkspaceColor shows, stored or hash-picked', () => {
    const map = Object.fromEntries(colors.WORKSPACE_COLORS.map((c) => [c.name, c.hex]))
    for (const ws of [{ id: 'a', icon: 'honey' }, { id: 'abc-123', icon: null }, { id: 'zz', icon: 'Briefcase' }, {}]) {
      const name = colors.resolveWorkspaceColorName(ws)
      expect(map[name]).toBe(colors.resolveWorkspaceColor(ws))
    }
    expect(colors.resolveWorkspaceColorName({ id: 'x', icon: 'honey' })).toBe('honey')
  })
})

