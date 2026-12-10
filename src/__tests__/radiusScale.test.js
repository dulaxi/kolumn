// Radius scale (DESIGN.md §4, plan 2026-12-09 Task 3). Tailwind's default
// radius scale is cleared in @theme; every corner is a named step, so a
// radius says where it belongs. Free-form corners that stay are in
// designSystemAllowList.js (rule 'radius') with a reason.
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { ALLOW_LIST } from './designSystemAllowList'

const SRC = resolve(__dirname, '..')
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

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) {
      if (name !== '__tests__') walk(p, out)
    } else if (/\.jsx?$/.test(name)) out.push(p)
  }
  return out
}

// Comments may describe a shape ("rounded rect", "rounded-[28px]"); blank
// them out but keep line numbers.
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:\w'"`])\/\/.*$/gm, '$1')
}

const files = walk(SRC).map((p) => ({ rel: relative(SRC, p), src: stripComments(readFileSync(p, 'utf8')) }))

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

export function findRadiusViolations(line) {
  const hits = []
  for (const { re } of RULES) for (const m of line.matchAll(re)) hits.push(m[0])
  return hits
}

function allowed(rel, tok) {
  const value = tok.replace(/^!/, '')
  return ALLOW_LIST.some((a) => a.rule === 'radius' && a.file === rel && a.value === value)
}

function scan() {
  const out = []
  const used = new Set()
  for (const { rel, src } of files) {
    src.split('\n').forEach((line, i) => {
      for (const tok of findRadiusViolations(line)) {
        if (allowed(rel, tok)) {
          used.add(`${rel}|${tok.replace(/^!/, '')}`)
          continue
        }
        out.push(`src/${rel}:${i + 1} ${tok}`)
      }
    })
  }
  return { out, used }
}

describe('radius scale in source', () => {
  const { out, used } = scan()

  it('no free-form or removed radius outside the allow-list', () => {
    expect(out).toEqual([])
  })

  it('every radius allow-list entry is still needed', () => {
    const stale = ALLOW_LIST.filter((a) => a.rule === 'radius')
      .filter((a) => !used.has(`${a.file}|${a.value}`))
      .map((a) => `${a.file} ${a.value}`)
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
