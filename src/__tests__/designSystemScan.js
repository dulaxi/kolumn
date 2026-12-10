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

// Run a finder over every file. `find(src)` returns [{ index, value }].
// Hits are grouped by file + value and checked against the allow-list,
// whose entries carry `count`: the exact number of occurrences allowed
// (summed when one value has several entries with different reasons).
// More hits than allowed are violations; fewer make the entries stale, so
// an entry never silently covers a new use. Line numbers are not part of
// an entry (they drift). `skip(rel)` leaves a file out of this rule;
// `files` and `allowList` default to src/ and ALLOW_LIST (tests pass
// fixtures).
export function scanRule(rule, find, { skip = () => false, files = sourceFiles(), allowList = ALLOW_LIST } = {}) {
  const entries = allowList.filter((a) => a.rule === rule)
  const found = new Map() // rel|value -> { rel, value, lines: [] }
  for (const { rel, src } of files) {
    if (skip(rel)) continue
    for (const { index, value } of find(src)) {
      const key = `${rel}|${value}`
      if (!found.has(key)) found.set(key, { rel, value, lines: [] })
      found.get(key).lines.push(lineAt(src, index))
    }
  }
  const allowedFor = (rel, value) =>
    entries.filter((a) => a.file === rel && a.value === value).reduce((n, a) => n + a.count, 0)

  const out = []
  for (const { rel, value, lines } of found.values()) {
    const allowed = allowedFor(rel, value)
    if (lines.length <= allowed) continue
    if (allowed === 0) for (const n of lines) out.push(`src/${rel}:${n} ${value}`)
    else out.push(`src/${rel}:${lines.join(',')} ${value} (${lines.length} found, ${allowed} allowed)`)
  }
  const stale = entries
    .filter((a) => (found.get(`${a.file}|${a.value}`)?.lines.length ?? 0) < allowedFor(a.file, a.value))
    .map((a) => `${a.file} ${a.value} (${found.get(`${a.file}|${a.value}`)?.lines.length ?? 0} found, ${allowedFor(a.file, a.value)} allowed)`)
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

// Raw colours: #rgb[a] / #rrggbb[aa]; rgb/rgba/hsl/hsla/hwb/lab/lch/
// oklab/oklch/color() functions; and Tailwind's named palette in classes
// (bg-white, text-gray-500, border-black/10). A hex may follow `_` inside an
// arbitrary value (shadow-[0_0_0_1px_#fff]); `&#039;` entities and
// `#add-card` anchors are not colours. A function must start at a
// non-identifier char, so currentColor(), getColor(), label( and
// color-mix() never match.
const HEX = '(?<![&A-Za-z0-9])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![A-Za-z0-9-])'
const COLOUR_FN = '(?<![A-Za-z0-9$-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\\([^)]*\\)?'
const TW_PALETTE =
  'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose'
const TW_NAMED =
  '(?<![\\w-])(?:bg|text|border(?:-[xytrblse])?|fill|stroke|ring|outline|from|via|to|shadow|divide|placeholder|caret|accent|decoration)' +
  `-(?:white|black|(?:${TW_PALETTE})-\\d{2,3})(?:\\/\\d+)?(?![\\w-])`
const COLOUR = new RegExp(`${HEX}|${COLOUR_FN}|${TW_NAMED}`, 'gi')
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

// Fractional Tailwind steps off the classic scale. v4 accepts any multiple
// of 0.25rem, so p-1.25 (5px) or leading-4.5 (18px) slip past the
// arbitrary-value guards. Spacing may use .5 on steps 0–3 (0.5 / 1.5 /
// 2.5 / 3.5, Tailwind's own); every other fraction, and any fractional
// leading, is off the scale.
const FRACTION = new RegExp(
  `${B}!?-?(?:(?:[pm][xytrblse]?|gap(?:-[xy])?|space-[xy])-(\\d+\\.\\d+)|leading-\\d+\\.\\d+)(?![\\w.])`,
  'g',
)
const ON_SCALE = new Set(['0.5', '1.5', '2.5', '3.5'])
export const findFractionalSteps = (src) =>
  [...src.matchAll(FRACTION)]
    .filter((m) => m[1] === undefined || !ON_SCALE.has(m[1])) // m[1]: a spacing step; none: leading
    .map((m) => ({ index: m.index, value: bare(m) }))

// Free-form heights: h-[30px], min-h-[1.5rem], size-[22px]. Controls take
// h-control-xs / h-control / h-control-lg; anything else is a named
// exception in the allow-list. Viewport and percentage heights (h-[65vh],
// max-h-[85dvh]) are layout, not a scale, and stay legal; so do max-h-*
// caps and var()/calc() values.
const HEIGHT = new RegExp(`${B}!?(?:min-h|h|size)-\\[[\\d.]+(?:px|r?em)\\]`, 'g')
export const findHeights = (src) => matchAll(HEIGHT, src, bare)

// Font weights: Tailwind's named weights (font-normal / medium / semibold
// …) or one of the arbitrary weights in DESIGN.md Tokens → Font weights.
// Any other font-[N] is a new weight and fails.
export const FONT_WEIGHTS = ['300', '425', '450', '520', '550']
const WEIGHT = new RegExp(`${B}!?font-\\[(\\d+)\\]`, 'g')
export const findWeights = (src) =>
  [...src.matchAll(WEIGHT)]
    .filter((m) => !FONT_WEIGHTS.includes(m[1]))
    .map((m) => ({ index: m.index, value: bare(m) }))

// Motion literals: Tailwind's raw duration-N / delay-N / ease-in|out|
// in-out|linear and arbitrary duration-[…ms] / ease-[cubic-bezier(…)];
// arbitrary animate-[… 175ms …]; and a CSS transition / animation string
// with a literal time (style={{ transition: 'opacity 200ms' }}). Durations and
// easings come from the --dur-* / --ease-* tokens: duration-[var(--dur-hover)]
// or duration-(--dur-drawer), ease-hover / ease-enter / ease-exit /
// ease-drawer.
const MOTION = new RegExp(
  `${B}!?(?:(?:duration|delay)-(?:\\d+|\\[[\\d.]+m?s\\])|ease-(?:linear|in|out|in-out|\\[[^\\]\\s]+\\])|animate-\\[[^\\]\\s]*\\d+m?s[^\\]\\s]*\\])(?![\\w-])` +
    `|\\b(transition|animation)(?:Duration)?\\s*:\\s*['"\`][^'"\`]*?\\d+m?s\\b`,
  'g',
)
export const findMotion = (src) => matchAll(MOTION, src, (m) => m[1] || bare(m))

// Inline style objects: a literal lineHeight, or a colour property set to
// a CSS colour keyword (any case). Hex/rgb/hsl there are caught by the
// colour guard; templates (`${size}px`) and var(...) are fine. Objects are
// those written in style={{ … }} (any whitespace), plus same-file
// `const x = { … }` objects passed as style={x} or named *Style/*style.
const NAMED =
  'white|black|red|green|blue|gray|grey|yellow|orange|purple|pink|brown|silver|navy|teal|maroon|olive|lime|aqua|fuchsia|cyan|magenta|beige|ivory|tan|gold|indigo|violet|crimson|coral|salmon'
const STYLE_PROP = new RegExp(
  `\\b(?:(lineHeight)\\s*:\\s*(?:[\\d.]|['"][\\d.])` +
    `|(color|backgroundColor|background|borderColor|outlineColor|fill|stroke|caretColor)\\s*:\\s*['"\`](?:${NAMED})['"\`])`,
  'gi',
)

// Index of the brace that closes the one at `open`.
function closeBrace(src, open) {
  let depth = 0
  for (let j = open; j < src.length; j++) {
    if (src[j] === '{') depth++
    else if (src[j] === '}' && --depth === 0) return j
  }
  return src.length
}

function styleObjects(src) {
  const blocks = []
  for (const m of src.matchAll(/\bstyle=\{\s*\{/g)) {
    const open = m.index + m[0].length - 1
    blocks.push([open, closeBrace(src, open)])
  }
  const names = new Set()
  for (const m of src.matchAll(/\bstyle=\{\s*([A-Za-z_$][\w$]*)\s*\}/g)) names.add(m[1])
  for (const m of src.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*(?:Style|style|STYLE))\s*=/g)) names.add(m[1])
  for (const name of names) {
    for (const m of src.matchAll(new RegExp(`\\b(?:const|let|var)\\s+${name.replace(/\$/g, '\\$')}\\s*=\\s*\\{`, 'g'))) {
      const open = m.index + m[0].length - 1
      blocks.push([open, closeBrace(src, open)])
    }
  }
  return blocks
}

export function findInlineStyles(src) {
  const out = []
  for (const [open, close] of styleObjects(src)) {
    for (const m of src.slice(open, close).matchAll(STYLE_PROP)) {
      out.push({ index: open + m.index, value: m[1] || m[2] })
    }
  }
  return out.sort((a, b) => a.index - b.index)
}

// Native form controls; src/components/ui/ owns the styled primitives.
const NATIVE = /<textarea\b|<select\b|\btype\s*=\s*\{?\s*["'`]checkbox["'`]\s*\}?/g
export const findNativeControls = (src) =>
  matchAll(NATIVE, src, (m) => (m[0].includes('checkbox') ? 'type="checkbox"' : m[0]))
