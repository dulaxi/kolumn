#!/usr/bin/env node
// One-shot codemod (design-system plan 2026-12-09, Task 3): free-form
// Tailwind corners → the named radius scale. Run from the repo root:
//   node scripts/codemods/radius.mjs [--dry]
// Rewrites src/**/*.{js,jsx} (not src/__tests__). Keeps `!` important
// markers, variant prefixes (md:, hover:) and corner forms (rounded-t-,
// rounded-br-). Non-numeric values (rounded-[inherit], rounded-[var(…)])
// are not lengths and are never touched. Comments are left alone. Prints a
// count per mapping.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '../..')
const SRC = join(ROOT, 'src')
const DRY = process.argv.includes('--dry')

// Arbitrary lengths → steps. On-scale values are identical; the rest are
// owner picks from the Task 1 sheet (rows 14–21).
const LENGTH = {
  '1px': 'full',     // row 19: audio bars
  '3px': 'md',       // row 18: transcript highlight
  '4px': 'md',       // rows 16–17: checkbox, bubble tail
  '6px': 'md',
  '10px': 'field',
  '14px': 'menu',    // row 14: kept as a named step
  '18px': 'bubble',  // row 15: kept as a named step
  '20px': 'sheet',
  '24px': '3xl',
  '0.6rem': 'auth',  // row 20: kept as a named step
  '2rem': 'panel',   // row 21: kept as a named step
}

// Bare `rounded` (Tailwind's 4px) is only the two checkboxes (row 16).
const BARE = 'md'

// Inline style literals → the token var of the same value.
const INLINE = { 12: 'xl', 16: '2xl', 18: 'bubble', 24: '3xl' }

const B = '(?<![\\w\\-\\[])'
const E = '(?![\\w\\-])'
const CORNER = '((?:-(?:[trblse]|[tb][lr]|s[se]|e[se]))?)'

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) {
      if (name !== '__tests__') walk(p, out)
    } else if (/\.jsx?$/.test(name)) out.push(p)
  }
  return out
}

const counts = {}
const bump = (k) => (counts[k] = (counts[k] || 0) + 1)

// Only rewrite code, not comments: split each file into comment and
// non-comment runs and transform the latter.
function mapCode(src, fn) {
  const re = /\/\*[\s\S]*?\*\/|(^|[^:\w'"`])\/\/.*$/gm
  let out = ''
  let last = 0
  for (const m of src.matchAll(re)) {
    const start = m.index + (m[1] ? m[1].length : 0)
    out += fn(src.slice(last, start)) + src.slice(start, m.index + m[0].length)
    last = m.index + m[0].length
  }
  return out + fn(src.slice(last))
}

function transform(code) {
  return code
    .replace(new RegExp(`${B}(!?)rounded${CORNER}-\\[([\\d.]+(?:px|rem))\\]`, 'g'), (m, bang, corner, len) => {
      const step = LENGTH[len]
      if (!step) throw new Error(`no mapping for ${m}`)
      bump(`rounded${corner}-[${len}] → rounded${corner}-${step}`)
      return `${bang}rounded${corner}-${step}`
    })
    .replace(new RegExp(`${B}(!?)rounded${CORNER}${E}`, 'g'), (m, bang, corner) => {
      bump(`rounded${corner} → rounded${corner}-${BARE}`)
      return `${bang}rounded${corner}-${BARE}`
    })
    .replace(/\bborderRadius(\s*:\s*)(?:(\d+)|'(\d+)px')/g, (m, sep, n, s) => {
      const px = Number(n ?? s)
      const step = INLINE[px]
      if (!step) throw new Error(`no mapping for ${m}`)
      bump(`borderRadius ${px} → var(--radius-${step})`)
      return `borderRadius${sep}'var(--radius-${step})'`
    })
}

for (const p of walk(SRC)) {
  const src = readFileSync(p, 'utf8')
  const next = mapCode(src, transform)
  if (next !== src) {
    if (!DRY) writeFileSync(p, next)
    console.log(`${DRY ? '[dry] ' : ''}${relative(ROOT, p)}`)
  }
}
for (const [k, n] of Object.entries(counts).sort()) console.log(`${String(n).padStart(3)}  ${k}`)
