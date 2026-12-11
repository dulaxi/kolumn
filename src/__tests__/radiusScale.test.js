// Radius scale (DESIGN.md Tokens → Radius, §3; plan 2026-12-09 Task 3). Tailwind's default
// radius scale is cleared in @theme; every corner is a named step, so a
// radius says where it belongs. Free-form corners that stay are in
// designSystemAllowList.js (rule 'radius') with a reason.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { SRC, scanRule, matchAll } from './designSystemScan'

const css = readFileSync(join(SRC, 'index.css'), 'utf8')
const theme = css.match(/@theme\s*\{([\s\S]*?)\n\}/)[1]

function token(name) {
  const m = theme.match(new RegExp(`^\\s*${name.replace(/-/g, '\\-')}:\\s*([^;]+);`, 'm'))
  return m ? m[1].trim() : undefined
}

const STEPS = {
  md: '6px',
  lg: '8px',
  field: '10px',
  xl: '12px',
  menu: '14px',     // floating menus, popovers, composers, mobile sheet tops
  '2xl': '16px',
  bubble: '18px',   // chat user bubble and its skeleton
  sheet: '20px',
  '3xl': '24px',
  panel: '2rem',    // large marketing / auth panels
  auth: '0.6rem',   // sign-in card fields and buttons
}

describe('radius tokens', () => {
  it("clears Tailwind's default radius scale", () => {
    expect(theme).toMatch(/^\s*--radius-\*:\s*initial;/m)
  })
  it.each(Object.entries(STEPS))('rounded-%s is exactly %s', (name, value) => {
    expect(token(`--radius-${name}`)).toBe(value)
  })
  it('the removed steps are gone', () => {
    for (const old of ['xs', 'sm', '4xl']) expect(token(`--radius-${old}`), old).toBeUndefined()
  })
  it('the scrollbar thumb is fully round (owner pick 18)', () => {
    const thumb = css.match(/^::-webkit-scrollbar-thumb\s*\{([^}]*)\}/m)[1]
    expect(thumb).toMatch(/border-radius:\s*9999px;/)
  })
})

// ---- source scan -------------------------------------------------------

const B = '(?<![\\w\\-\\[])' // a class starts here (not mid-word, not inside [...])
const E = '(?![\\w\\-])'
const CORNER = '(?:-(?:[trblse]|[tb][lr]|s[se]|e[se]))?'
const RULES = [
  // Removed steps: rounded-sm, rounded-t-xs, rounded-4xl …
  { re: new RegExp(`${B}!?rounded${CORNER}-(?:xs|sm|4xl)${E}`, 'g') },
  // Bare rounded / rounded-t (Tailwind's 4px default)
  { re: new RegExp(`${B}!?rounded${CORNER}${E}`, 'g') },
  // Raw lengths: rounded-[10px], rounded-t-[14px], rounded-[.5rem]
  { re: new RegExp(`${B}!?rounded${CORNER}-\\[[\\d.][^\\]\\s]*\\]`, 'g') },
  // Inline literal radius: borderRadius: 18 / '12px'
  { re: /\bborderRadius\s*:\s*['"`]?[\d.]/g },
]

function findRadius(src) {
  return RULES.flatMap(({ re }) => matchAll(re, src, (m) => m[0].replace(/^!/, '')))
}

export function findRadiusViolations(line) {
  return findRadius(line).map((h) => h.value)
}

describe('radius scale in source', () => {
  const { out, stale } = scanRule('radius', findRadius)

  it('no free-form or removed radius outside the allow-list', () => {
    expect(out).toEqual([])
  })

  it('every radius allow-list entry is still needed', () => {
    expect(stale).toEqual([])
  })

  it('rejects free-form corners', () => {
    const bad = 'rounded rounded-sm rounded-t-[14px] !rounded-[0.6rem] md:rounded-[2rem] rounded-br-[4px] rounded-4xl rounded-t'
    expect(findRadiusViolations(bad)).toHaveLength(8)
    expect(findRadiusViolations('style={{ borderRadius: 18 }}')).toHaveLength(1)
  })

  it('accepts the scale and non-numeric values', () => {
    const ok = 'rounded-md rounded-t-menu rounded-br-md rounded-[inherit] rounded-[var(--plan-card-radius)] rounded-full md:rounded-panel !rounded-auth'
    expect(findRadiusViolations(ok)).toEqual([])
    expect(findRadiusViolations("style={{ borderRadius: 'var(--radius-bubble)' }}")).toEqual([])
  })
})
