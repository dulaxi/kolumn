// Shared source scan for the design-system guards (typeRoles,
// radiusScale, designSystemGuards). Reads every src/**/*.{js,jsx} once,
// with comments blanked out (line numbers kept), and checks hits against
// designSystemAllowList.js.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { parse } from '@babel/parser'
import { ALLOW_LIST } from './designSystemAllowList'

export const SRC = resolve(__dirname, '..')

// Tests describe the rules; sandbox pages are dev-only scratch.
const SKIP_DIRS = [/^__tests__$/, /^pages\/sandbox$/]

export function walk(dir = SRC, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) {
      if (!SKIP_DIRS.some((re) => re.test(relative(SRC, p)))) walk(p, out)
    } else if (/\.jsx?$/.test(name)) out.push(p)
  }
  return out
}

// Comments may name a rule or a value ("#fff fallback", "rounded-[28px]").
// Blank them out but keep every newline so line numbers hold. Babel finds
// the comments, so `https://` in a string or `image/*` in an attribute is
// never mistaken for one.
export function stripComments(src) {
  const { comments } = parse(src, {
    sourceType: 'module',
    plugins: ['jsx'],
    errorRecovery: true,
  })
  let out = src
  for (const c of comments) {
    out = out.slice(0, c.start) + out.slice(c.start, c.end).replace(/[^\n]/g, ' ') + out.slice(c.end)
  }
  return out
}

let cache
export function sourceFiles() {
  cache ??= walk().map((p) => {
    const raw = readFileSync(p, 'utf8')
    return { rel: relative(SRC, p), raw, src: stripComments(raw) }
  })
  return cache
}

export function lineAt(src, index) {
  let n = 1
  for (let i = 0; i < index; i++) if (src.charCodeAt(i) === 10) n++
  return n
}

// Run a finder over every file. `find(src)` returns [{ index, value }];
// hits whose value is allow-listed for this rule and file are recorded
// as used (so stale entries fail), the rest are violations. `skip(rel)`
// leaves a file out of this rule.
export function scanRule(rule, find, { skip = () => false } = {}) {
  const out = []
  const used = new Set()
  for (const { rel, src } of sourceFiles()) {
    if (skip(rel)) continue
    for (const { index, value } of find(src)) {
      if (ALLOW_LIST.some((a) => a.rule === rule && a.file === rel && a.value === value)) {
        used.add(`${rel}|${value}`)
      } else {
        out.push(`src/${rel}:${lineAt(src, index)} ${value}`)
      }
    }
  }
  const stale = ALLOW_LIST.filter((a) => a.rule === rule && !used.has(`${a.file}|${a.value}`)).map(
    (a) => `${a.file} ${a.value}`,
  )
  return { out, stale }
}

// Every match of a global regex as { index, value }.
export function matchAll(re, src, value = (m) => m[0]) {
  return [...src.matchAll(re)].map((m) => ({ index: m.index, value: value(m) }))
}

// ---- finders -----------------------------------------------------------
// Each takes source text and returns [{ index, value }]; `value` is what an
// allow-list entry names.

const B = '(?<![\\w\\-\\[])' // a class starts here (not mid-word, not inside [...])
const bare = (m) => m[0].replace(/^!/, '')

// Raw colour literals: #rgb[a] / #rrggbb[aa] and rgb()/rgba()/hsl()/hsla().
// `&#039;` entities and `#add-card` anchors are not colours.
const COLOUR = /(?<![&\w])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])|(?<![a-z-])(?:rgba?|hsla?)\([^)]*\)?/gi
export const findColours = (src) => matchAll(COLOUR, src)

// Free-form line heights: leading-[18px], leading-[1.4]. Keywords
// (inherit, var(...)) are fine.
const LEADING = new RegExp(`${B}!?leading-\\[[\\d.][^\\]\\s]*\\]`, 'g')
export const findLeadings = (src) => matchAll(LEADING, src, bare)

// Free-form padding, margin, gap and space-between: px-[5px], -mb-[2px],
// gap-x-[18px]. Functions (max(...), calc(...)) are fine.
const SPACING = new RegExp(
  `${B}!?-?(?:[pm][xytrblse]?|gap(?:-[xy])?|space-[xy])-\\[[\\d.][^\\]\\s]*\\]`,
  'g',
)
export const findSpacings = (src) => matchAll(SPACING, src, bare)

// Inside a style={{ … }} object: a literal lineHeight, or a colour
// property set to a CSS colour keyword. Hex/rgb/hsl there are caught by
// the colour guard; templates (`${size}px`) and var(...) are fine.
const NAMED =
  'white|black|red|green|blue|gray|grey|yellow|orange|purple|pink|brown|silver|navy|teal|maroon|olive|lime|aqua|fuchsia|cyan|magenta|beige|ivory|tan|gold|indigo|violet|crimson|coral|salmon'
const STYLE_PROP = new RegExp(
  `\\b(?:(lineHeight)\\s*:\\s*(?:[\\d.]|['"][\\d.])` +
    `|(color|backgroundColor|background|borderColor|outlineColor|fill|stroke|caretColor)\\s*:\\s*['"\`](?:${NAMED})['"\`])`,
  'g',
)
export function findInlineStyles(src) {
  const out = []
  let i = 0
  while ((i = src.indexOf('style={{', i)) !== -1) {
    const start = i + 'style={'.length
    let depth = 0
    let j = start
    for (; j < src.length; j++) {
      if (src[j] === '{') depth++
      else if (src[j] === '}' && --depth === 0) break
    }
    for (const m of src.slice(start, j).matchAll(STYLE_PROP)) {
      out.push({ index: start + m.index, value: m[1] || m[2] })
    }
    i = j
  }
  return out
}

// Native form controls; src/components/ui/ owns the styled primitives.
const NATIVE = /<textarea\b|<select\b|\btype=\{?["'`]checkbox["'`]\}?/g
export const findNativeControls = (src) =>
  matchAll(NATIVE, src, (m) => (m[0].includes('checkbox') ? 'type="checkbox"' : m[0]))
