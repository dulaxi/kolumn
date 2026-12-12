#!/usr/bin/env node
// One-shot codemod (design-system plan 2026-12-09, Task 2): raw Tailwind
// text sizes → named type roles. Run from the repo root:
//   node scripts/codemods/type-roles.mjs [--dry]
// Rewrites src/**/*.{js,jsx} (not src/__tests__). Keeps `!` important
// markers and variant prefixes (sm:, hover:, …). Colour classes such as
// text-[var(--text-primary)] and alignment (text-left) are not sizes and
// are never touched. Prints a count per mapping.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '../..')
const SRC = join(ROOT, 'src')
const DRY = process.argv.includes('--dry')

// Named defaults → roles. Values match exactly (size + leading) except the
// strays the owner picked on the Task 1 sheet (lg, 3xl, 4xl).
const NAMED = {
  xs: 'caption',        // 12/16
  sm: 'body',           // 14/20
  base: 'reading',      // 16/24
  lg: 'heading',        // 18/28 → 20/28 (owner pick 3)
  xl: 'heading',        // 20/28
  '2xl': 'page-title',  // 24/32
  '3xl': 'hero',        // 30/36 → 32/40 (owner pick 9)
  '4xl': 'hero',        // 36/40 → 32/40 (owner pick 10)
}

// Arbitrary px → roles. On-scale sizes gain the role's leading where they
// had none (inherited before). Off-scale values are owner picks (Task 1).
const PX = {
  11: 'micro',
  12: 'caption',
  13: 'footnote',
  14: 'body',
  15: 'prose',
  16: 'reading',
  17: 'reading',     // pick 2
  19: 'heading',     // pick 4
  20: 'heading',
  21: 'mk-lead',     // pick 5
  22: 'heading',     // pick 6
  24: 'page-title',
  26: 'page-title',  // pick 7
  28: 'hero',        // pick 8
  32: 'hero',
  36: 'hero',        // pick 10
}

// Marketing fluid tokens: renamed, values unchanged.
const MK = ['display', 'title', 'article', 'section', 'lead', 'copy']

// 10px stays only on avatar initials (exception, owner 2026-12-09). The
// landing page's Slack/transcript/Gmail mocks were pick 1 → text-micro.
const MICRO_10PX = { 'pages/LandingPage.jsx': { keepLines: [618] } }

// Whole-element picks where the class list is rewritten as a unit.
const ELEMENT = [
  // pick 12: landing hero h1
  { file: 'pages/LandingPage.jsx', from: 'text-5xl sm:text-6xl lg:text-[3.5rem] xl:text-6xl', to: 'text-mk-display' },
  // pick 11: legal doc h1 (its own leading classes stay)
  { file: 'pages/marketing/LegalDocPage.jsx', from: 'text-[40px] leading-[1.1] tracking-tight sm:text-[48px]', to: 'text-mk-article leading-[1.1] tracking-tight' },
]

const B = '(?<![\\w\\-\\[])'
const E = '(?![\\w\\-])'
const counts = {}
const bump = (k) => { counts[k] = (counts[k] || 0) + 1 }

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) { if (name !== '__tests__') walk(p, out) }
    else if (/\.jsx?$/.test(name)) out.push(p)
  }
  return out
}

function rewriteLine(rel, line, lineNo) {
  for (const el of ELEMENT) {
    if (el.file === rel && line.includes(el.from)) {
      line = line.replace(el.from, el.to)
      bump(`${el.from} → ${el.to}`)
    }
  }
  line = line.replace(new RegExp(`${B}(!?)text-(xs|sm|base|lg|xl|2xl|3xl|4xl)(!?)${E}`, 'g'), (_, a, k, z) => {
    bump(`text-${k} → text-${NAMED[k]}`)
    return `${a}text-${NAMED[k]}${z}`
  })
  line = line.replace(new RegExp(`${B}(!?)text-\\[(\\d+)px\\](!?)${E}`, 'g'), (m, a, n, z) => {
    let role = PX[n]
    if (n === '10' && MICRO_10PX[rel] && !MICRO_10PX[rel].keepLines.includes(lineNo)) role = 'micro'
    if (!role) return m // 9/10px avatar initials stay (allow-listed)
    bump(`text-[${n}px] → text-${role}`)
    return `${a}text-${role}${z}`
  })
  line = line.replace(new RegExp(`${B}(!?)text-(${MK.join('|')})(!?)${E}`, 'g'), (_, a, k, z) => {
    bump(`text-${k} → text-mk-${k}`)
    return `${a}text-mk-${k}${z}`
  })
  // Collapse a responsive step that now names the same role as its base:
  // "text-heading sm:text-heading" → "text-heading".
  line = line.replace(/(?<![\w\-:])(text-[a-z][\w-]*) (?:sm|md|lg|xl):\1(?![\w-])/g, (_, r) => {
    bump(`collapsed duplicate responsive ${r}`)
    return r
  })
  return line
}

const changed = []
for (const p of walk(SRC)) {
  const rel = relative(SRC, p)
  const src = readFileSync(p, 'utf8')
  const out = src.split('\n').map((l, i) => rewriteLine(rel, l, i + 1)).join('\n')
  if (out !== src) {
    changed.push(rel)
    if (!DRY) writeFileSync(p, out)
  }
}

for (const [k, v] of Object.entries(counts).sort((a, b) => b[1] - a[1])) console.log(String(v).padStart(4), k)
console.log(`${changed.length} files ${DRY ? 'would change' : 'changed'}`)
