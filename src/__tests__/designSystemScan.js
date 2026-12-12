// Shared source scan for the design-system guards (typeRoles,
// radiusScale, designSystemGuards). Reads every src/**/*.{js,jsx} (and,
// for the css rule, src/**/*.css) once, with comments blanked out (line
// numbers kept), and checks hits against designSystemAllowList.js.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { parse } from '@babel/parser'
import { ALLOW_LIST } from './designSystemAllowList'

export const SRC = resolve(__dirname, '..')

// Tests describe the rules; sandbox pages are dev-only scratch.
const SKIP_DIRS = [/^__tests__$/, /^pages\/sandbox$/]

export function walk(dir = SRC, out = [], ext = /\.jsx?$/) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) {
      if (!SKIP_DIRS.some((re) => re.test(relative(SRC, p)))) walk(p, out, ext)
    } else if (ext.test(name)) out.push(p)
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

// CSS comments blanked the same way (newlines kept).
export const stripCssComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '))

let cssCache
export function cssFiles() {
  cssCache ??= walk(SRC, [], /\.css$/).map((p) => {
    const raw = readFileSync(p, 'utf8')
    return { rel: relative(SRC, p), raw, src: stripCssComments(raw) }
  })
  return cssCache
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
// in-page anchors are not colours: `#add-card`, a hash after a path
// ('/#abc'), and a hex-looking id where a link or selector is expected
// (a JSX attribute href="#abc" / to='#fade' — not an assignment such as
// x.to = '#fff' — querySelector('#cafe'), closest(…),
// hash === '#bed'). A function must start at a non-identifier char, so
// currentColor(), getColor(), label( and color-mix() never match; one
// whose first argument is a var() is a token channel (rgb(var(--ink)),
// rgba(var(--ink), 0.5)), not a raw colour.
const ANCHOR =
  '(?<!(?:(?<=\\s)(?:href|to)=\\{?\\s*|(?:querySelector(?:All)?|closest|matches)\\(\\s*|\\bhash\\s*!?===?\\s*)[\'"`])'
const HEX = `${ANCHOR}(?<![&A-Za-z0-9/])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![A-Za-z0-9-])`
const COLOUR_FN = '(?<![A-Za-z0-9$-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\\((?!\\s*var\\()[^)]*\\)?'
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
// arbitrary animate-[… 175ms …]; a CSS transition* / animation* string
// with a literal time (style={{ transition: 'opacity 200ms' }},
// transitionDelay: '100ms', animationDelay: '0.2s'); and an easing keyword
// or function on a *TimingFunction key (transitionTimingFunction:
// 'ease-in-out' / 'cubic-bezier(…)'). The value is the base word,
// 'transition' or 'animation'. Durations and
// easings come from the --dur-* / --ease-* tokens: duration-[var(--dur-hover)]
// or duration-(--dur-drawer), ease-hover / ease-enter / ease-exit /
// ease-drawer.
const MOTION = new RegExp(
  `${B}!?(?:(?:duration|delay)-(?:\\d+|\\[[\\d.]+m?s\\])|ease-(?:linear|in|out|in-out|\\[[^\\]\\s]+\\])|animate-\\[[^\\]\\s]*\\d+m?s[^\\]\\s]*\\])(?![\\w-])` +
    `|\\b(transition|animation)[A-Za-z]*\\s*:\\s*['"\`][^'"\`]*?\\d+m?s\\b` +
    `|\\b(transition|animation)TimingFunction\\s*:\\s*['"\`](?:ease(?:-in|-out|-in-out)?|linear|step-start|step-end|cubic-bezier\\(|steps\\()`,
  'g',
)
export const findMotion = (src) => matchAll(MOTION, src, (m) => m[1] || m[2] || bare(m))

// Inline style objects: a literal lineHeight; a colour property set to a
// CSS colour keyword (any case); a literal padding* / margin* / gap /
// rowGap / columnGap / fontWeight (a number or a string starting with a
// digit; a plain 0 is a reset and passes); and a transition* /
// animation* set to a bare number (a timed string such as 'opacity 200ms'
// is the motion guard's). Hex/rgb/hsl there are caught by the colour
// guard; templates (`${size}px`), identifiers (dnd-kit's transform /
// transition) and var(...) are fine. Objects are those written in
// style={{ … }} (any whitespace), plus same-file `const x = { … }` objects
// passed as style={x} or named *Style/*style. Objects built by spread or a
// function are not read (DESIGN.md §11).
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

const NOT_ZERO = `(?!['"\`]?-?0(?:px)?['"\`]?\\s*[,}\\n])`
const STYLE_LITERAL = new RegExp(
  `\\b((?:padding|margin)(?:Top|Right|Bottom|Left|Inline|Block)?(?:Start|End)?|gap|rowGap|columnGap|fontWeight)` +
    `\\s*:\\s*${NOT_ZERO}(?:-?[\\d.]|['"\`]-?[\\d.])` +
    `|\\b((?:transition|animation)[A-Za-z]*)\\s*:\\s*-?[\\d.]`,
  'g',
)

export function findInlineStyles(src) {
  const out = []
  for (const [open, close] of styleObjects(src)) {
    const body = src.slice(open, close)
    for (const m of body.matchAll(STYLE_PROP)) out.push({ index: open + m.index, value: m[1] || m[2] })
    for (const m of body.matchAll(STYLE_LITERAL)) out.push({ index: open + m.index, value: m[1] || m[2] })
  }
  return out.sort((a, b) => a.index - b.index)
}

// Native form controls; src/components/ui/ owns the styled primitives.
const NATIVE = /<textarea\b|<select\b|\btype\s*=\s*\{?\s*["'`]checkbox["'`]\s*\}?/g
export const findNativeControls = (src) =>
  matchAll(NATIVE, src, (m) => (m[0].includes('checkbox') ? 'type="checkbox"' : m[0]))

// ---- leading overrides ----------------------------------------------------
// A type role (text-body …) carries its own line height. A named leading-*
// (leading-none … loose, or a numeric step) in the same class list
// overrides it. A class list is a className attribute (its whole "…" or
// {…} expression, so cn('text-body', 'leading-6') counts) or any other
// single string literal (a class constant). leading-[…] and fractional
// steps have their own guards.
const ROLE = new RegExp(
  `${B}!?text-(?:micro|caption|footnote|body|prose|reading|heading|page-title|hero|mk-(?:display|title|article|section|lead|copy))(?![\\w-])`,
)
const NAMED_LEADING = new RegExp(`${B}!?leading-(?:none|tight|snug|normal|relaxed|loose|\\d+)(?![\\w.-])`, 'g')
const STRING = /'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g

function classLists(src) {
  const lists = []
  for (const m of src.matchAll(/\bclassName\s*=\s*(["'{])/g)) {
    const start = m.index + m[0].length - 1
    const end = m[1] === '{' ? closeBrace(src, start) : src.indexOf(m[1], start + 1)
    lists.push([start, end < 0 ? src.length : end + 1])
  }
  const inside = (i) => lists.some(([a, b]) => i >= a && i < b)
  for (const m of src.matchAll(STRING)) if (!inside(m.index)) lists.push([m.index, m.index + m[0].length])
  return lists
}

export function findLeadingOverrides(src) {
  const out = []
  for (const [a, b] of classLists(src)) {
    const list = src.slice(a, b)
    if (!ROLE.test(list)) continue
    for (const m of list.matchAll(NAMED_LEADING)) out.push({ index: a + m.index, value: bare(m) })
  }
  return out.sort((x, y) => x.index - y.index)
}

// ---- framer-motion timing ---------------------------------------------
// In a file that imports motion / framer-motion, a literal duration or
// delay inside a transition={{ … }} prop or a transition: { … } key
// (variants, exit). Identifiers and expressions starting with one
// (i * 0.08, DUR) pass; toast options ({ duration: 4000 }) are never inside
// a transition block.
const MOTION_IMPORT = /\bfrom\s+['"](?:motion(?:\/[\w-]+)?|framer-motion)['"]/
const MOTION_TIME = /\b(duration|delay)\s*:\s*-?[\d.]/g

export function findMotionJs(src) {
  if (!MOTION_IMPORT.test(src)) return []
  const seen = new Map()
  for (const m of src.matchAll(/\btransition(?:\s*=\s*\{\s*|\s*:\s*)\{/g)) {
    const open = m.index + m[0].length - 1
    const close = closeBrace(src, open)
    for (const t of src.slice(open, close).matchAll(MOTION_TIME)) seen.set(open + t.index, t[1])
  }
  return [...seen].sort((x, y) => x[0] - y[0]).map(([index, value]) => ({ index, value }))
}

// ---- .css files ---------------------------------------------------------
// src/**/*.css outside the token blocks: @theme, @font-face, and blocks
// whose selector is only :root / [data-theme=…] (also inside @media).
// Selectors and keyframe stops are blanked, then each declaration is read:
// a literal font-size / line-height / border-*radius / padding* /
// margin* / gap; a font-weight outside FONT_WEIGHTS; a time in a
// transition* / animation* value (each one, var() fallbacks included); a
// colour keyword on a colour property; and any raw colour (hex, rgb() …).
// An @apply line is read with the class guards. Values that start with a
// function (var(), calc()) or a keyword pass; a plain 0 passes.
const TOKEN_BLOCK = (prelude) =>
  /^@(?:theme|font-face)\b/.test(prelude) ||
  prelude.split(',').every((p) => /^\s*(?::root|\[data-theme(?:=["']?[\w-]+["']?)?\])\s*$/.test(p))

const blank = (s) => s.replace(/[^\n]/g, ' ')

// Blank token blocks and every selector, keeping offsets.
function cssValues(src) {
  let out = stripCssComments(src)
  let start = 0
  for (let i = 0; i < out.length; i++) {
    const c = out[i]
    if (c === ';' || c === '}') start = i + 1
    else if (c === '{') {
      const prelude = out.slice(start, i).trim()
      if (TOKEN_BLOCK(prelude)) {
        const end = closeBrace(out, i)
        out = out.slice(0, start) + blank(out.slice(start, end + 1)) + out.slice(end + 1)
        i = end
      } else {
        out = out.slice(0, start) + blank(out.slice(start, i)) + out.slice(i)
      }
      start = i + 1
    }
  }
  return out
}

const CSS_DECL =
  /(?<![\w-])(font-size|line-height|font-weight|border(?:-(?:top|bottom|start|end)-(?:left|right|start|end))?-radius|(?:padding|margin)(?:-[a-z]+)*|gap|row-gap|column-gap|(?:transition|animation)(?:-[a-z]+)*|color|background(?:-color)?|border(?:-[a-z]+)?-color|outline-color|fill|stroke|caret-color)\s*:\s*([^;{}]+)/g
const CSS_TIME = /(?<![\w.-])[\d.]+m?s\b/g
const CSS_NAMED = new RegExp(`^(?:${NAMED})$`, 'i')
// Class guards an @apply line is read with (colours come from the colour
// pass over the whole file).
const APPLY_TYPE = new RegExp(`${B}!?text-(?:(?:xs|sm|base|lg|xl|[2-9]xl)(?![\\w-])|\\[(?:\\d|\\.\\d|length:|clamp\\()[^\\]\\s]*\\])`, 'g')
const APPLY_RADIUS = new RegExp(`${B}!?rounded(?:-[a-z]{1,2})?-(?:\\[[\\d.][^\\]\\s]*\\]|(?:xs|sm|4xl)(?![\\w-]))`, 'g')

export function findCss(src) {
  const v = cssValues(src)
  const out = []
  for (const m of v.matchAll(CSS_DECL)) {
    const prop = m[1]
    const raw = m[2].replace(/\s*!important\s*$/, '').trim()
    const at = m.index
    const literal = /^-?\.?\d/.test(raw)
    const allZero = raw.split(/\s+/).every((t) => /^-?0(?:px)?$/.test(t))
    if (/^(?:font-size|line-height)$/.test(prop) || /radius$/.test(prop)) {
      if (literal && !allZero) out.push({ index: at, value: `${prop}: ${raw}` })
    } else if (prop === 'font-weight') {
      if (/^\d+$/.test(raw) && !FONT_WEIGHTS.includes(raw)) out.push({ index: at, value: `${prop}: ${raw}` })
    } else if (/^(?:padding|margin)|gap$/.test(prop)) {
      if (literal && !allZero) out.push({ index: at, value: `${prop}: ${raw}` })
    } else if (/^(?:transition|animation)/.test(prop)) {
      const off = m[0].indexOf(m[2])
      for (const t of m[2].matchAll(CSS_TIME)) out.push({ index: at + off + t.index, value: `${prop}: ${t[0]}` })
    } else if (CSS_NAMED.test(raw)) {
      out.push({ index: at, value: `${prop}: ${raw}` })
    }
  }
  out.push(...findColours(v))
  for (const m of v.matchAll(/@apply\s+([^;}]+)/g)) {
    const off = m.index + m[0].indexOf(m[1])
    const classes = m[1]
    for (const find of [
      (s) => matchAll(APPLY_TYPE, s, bare),
      (s) => matchAll(APPLY_RADIUS, s, bare),
      findSpacings, findHeights, findWeights, findFractionalSteps, findMotion, findLeadings,
    ]) {
      for (const h of find(classes)) out.push({ index: off + h.index, value: h.value })
    }
  }
  return out.sort((a, b) => a.index - b.index)
}
