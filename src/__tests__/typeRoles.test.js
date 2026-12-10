// Type roles (DESIGN.md §2, plan 2026-12-09 Task 2). Tailwind's default
// text scale is cleared in @theme; every size is a named role, so a size
// says what the text is for. Raw sizes that stay are in
// designSystemAllowList.js with a reason.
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

const ROLES = {
  micro: ['11px', '16px'],
  caption: ['12px', '16px'],
  footnote: ['13px', '18px'],
  body: ['14px', '20px'],
  prose: ['15px', '22px'],
  reading: ['16px', '24px'],
  heading: ['20px', '28px'],
  'page-title': ['24px', '32px'],
  hero: ['32px', '40px'],
}

const MARKETING = {
  'mk-display': ['clamp(2.625rem, calc(2.625rem + (100vw - 20rem) * 0.02679), 4.5rem)', '1.08'],
  'mk-title': ['clamp(2.375rem, calc(2.375rem + (100vw - 20rem) * 0.02321), 4rem)', '1.1'],
  'mk-article': ['clamp(2.1875rem, calc(2.1875rem + (100vw - 20rem) * 0.01518), 3.25rem)', '1.2'],
  'mk-section': ['clamp(2.125rem, calc(2.125rem + (100vw - 20rem) * 0.01607), 3.25rem)', '1.15'],
  'mk-lead': ['1.25rem', '1.6'],
  'mk-copy': ['1.0625rem', '1.6'],
}

describe('type-role tokens', () => {
  it("clears Tailwind's default text scale", () => {
    expect(theme).toMatch(/^\s*--text-\*:\s*initial;/m)
  })
  // Leadings are written as the ratio leading/size — calc(20 / 14) — so they
  // compute to the exact px (14px text, 20px line) while children inherit a
  // ratio, as Tailwind's own scale did. A px value would hand children of a
  // different size the parent's px line (moved avatar initials and chips).
  it.each(Object.entries(ROLES))('text-%s has its exact size and leading', (name, [size, leading]) => {
    expect(token(`--text-${name}`)).toBe(size)
    expect(token(`--text-${name}--line-height`)).toBe(`calc(${parseInt(leading)} / ${parseInt(size)})`)
  })
  it.each(Object.entries(MARKETING))('text-%s keeps its fluid value', (name, [size, leading]) => {
    expect(token(`--text-${name}`)).toBe(size)
    expect(token(`--text-${name}--line-height`)).toBe(leading)
  })
  it('the old marketing names are gone', () => {
    for (const old of ['display', 'title', 'article', 'section', 'lead', 'copy']) {
      expect(token(`--text-${old}`), old).toBeUndefined()
    }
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

const files = walk(SRC).map((p) => ({ rel: relative(SRC, p), src: readFileSync(p, 'utf8') }))

const B = '(?<![\\w\\-\\[])' // a class starts here (not mid-word, not a var())
const E = '(?![\\w\\-])'
const RULES = [
  // Tailwind's named scale (cleared) and the pre-rename marketing names.
  { re: new RegExp(`${B}!?text-(xs|sm|base|lg|xl|[2-9]xl)${E}`, 'g'), kind: 'named' },
  { re: new RegExp(`${B}!?text-(display|title|article|section|lead|copy)${E}`, 'g'), kind: 'old-marketing' },
  // Raw lengths: text-[13px], text-[1.1rem], text-[length:…], text-[clamp(…)]
  { re: new RegExp(`${B}!?text-\\[(?:\\d|\\.\\d|length:|clamp\\()[^\\]\\s]*\\]`, 'g'), kind: 'raw' },
  // Inline sizes
  { re: /\bfontSize\s*:|font-size\s*:/g, kind: 'inline' },
]

function allowed(rel, tok) {
  const value = tok.replace(/^!/, '').replace(/\s*:$/, '')
  return ALLOW_LIST.some((a) => a.rule === 'type-size' && a.file === rel && a.value === value)
}

function scan() {
  const out = []
  const used = new Set()
  for (const { rel, src } of files) {
    src.split('\n').forEach((line, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) return // comments may name a class
      for (const { re } of RULES) {
        for (const m of line.matchAll(re)) {
          const tok = m[0].replace(/\s+/g, '')
          if (allowed(rel, tok)) {
            used.add(`${rel}|${tok.replace(/^!/, '').replace(/:$/, '')}`)
            continue
          }
          out.push(`src/${rel}:${i + 1} ${m[0]}`)
        }
      }
    })
  }
  return { out, used }
}

describe('type roles in source', () => {
  const { out, used } = scan()

  it('no raw or named text size outside the allow-list', () => {
    expect(out).toEqual([])
  })

  it('every type-size allow-list entry is still needed', () => {
    const stale = ALLOW_LIST.filter((a) => a.rule === 'type-size')
      .filter((a) => !used.has(`${a.file}|${a.value}`))
      .map((a) => `${a.file} ${a.value}`)
    expect(stale).toEqual([])
  })

  it('every allow-list entry has a file, rule, value and reason', () => {
    for (const a of ALLOW_LIST) {
      expect(a.file && a.rule && a.value && a.reason, JSON.stringify(a)).toBeTruthy()
    }
  })

  it('does not flag colour or alignment classes', () => {
    const sample = 'text-[var(--text-primary)] text-left text-center text-wrap text-ellipsis hover:text-[var(--text-secondary)]'
    for (const { re } of RULES) expect(sample.match(re)).toBeNull()
  })
})
