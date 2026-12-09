import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { IconContext, Bell } from '@phosphor-icons/react'
import { ICON_DEFAULTS } from '../constants/icons'

const SRC = resolve(__dirname, '..')

// Parked AI/chat surfaces + marketing/landing/klay are excluded.
const SKIP = [
  /^components\/chat\//,
  /^pages\/ChatPage\.jsx$/,
  /^pages\/ChatListPage\.jsx$/,
  /QuickAddBar\.jsx$/,
  /^components\/marketing\//,
  /^pages\/marketing\//,
  /^pages\/LandingPage\.jsx$/,
  /^pages\/BlogPostPage\.jsx$/,
  /^components\/klay\//,
]

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) {
      if (name === '__tests__') continue
      walk(p, out)
    } else if (/\.jsx$/.test(name)) out.push(p)
  }
  return out
}

const files = walk(SRC)
  .map((p) => ({ p, rel: relative(SRC, p) }))
  .filter(({ rel }) => !SKIP.some((re) => re.test(rel)))

// Opening tags of icon elements, matched across lines. An icon is a tag whose
// name is imported from @phosphor-icons/react in that file, or DynamicIcon /
// Icon / TemplateIcon. Attributes are scanned with brace/quote tracking so
// `=>` and nested JSX inside props don't end the tag early.
const EXTRA = ['DynamicIcon', 'Icon', 'TemplateIcon']

function iconNames(src) {
  const names = new Set(EXTRA)
  for (const m of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*'@phosphor-icons\/react'/g)) {
    for (const part of m[1].split(',')) {
      const n = part.trim().split(/\s+as\s+/).pop()
      if (n) names.add(n)
    }
  }
  return names
}

function iconTags(src) {
  const names = iconNames(src)
  const out = []
  const re = /<([A-Z][A-Za-z0-9]*)(?=[\s/>])/g
  let m
  while ((m = re.exec(src))) {
    if (!names.has(m[1])) continue
    let i = re.lastIndex
    let depth = 0
    let quote = null
    for (; i < src.length; i++) {
      const c = src[i]
      if (quote) {
        if (c === quote && src[i - 1] !== '\\') quote = null
      } else if (depth === 0 && (c === '"' || c === "'")) quote = c
      else if (c === '{') depth++
      else if (c === '}') depth--
      else if (depth > 0 && (c === '`' || c === '"' || c === "'")) quote = c
      else if (c === '>' && depth === 0 && src[i - 1] !== '=') break
    }
    const line = src.slice(0, m.index).split('\n').length
    out.push({ line, tag: src.slice(m.index, i + 1) })
  }
  return out
}

function hits(test) {
  const out = []
  for (const { p, rel } of files) {
    for (const { line, tag } of iconTags(readFileSync(p, 'utf8'))) {
      if (tag.includes('data-icon-exempt')) continue
      if (test(tag)) out.push(`src/${rel}:${line}`)
    }
  }
  return out
}

describe('icon rules', () => {
  it('defaults are regular / 20 and reach icons through the provider', () => {
    expect(ICON_DEFAULTS).toEqual({ weight: 'regular', size: 20 })
    const html = renderToStaticMarkup(
      createElement(IconContext.Provider, { value: ICON_DEFAULTS }, createElement(Bell)),
    )
    expect(html).toMatch(/width="20"/)
  })
  it('no bold / duotone / light weights', () => {
    expect(hits((t) => /weight=(?:"|\{[^}]*['"`])(bold|duotone|light)/.test(t))).toEqual([])
  })
  it('icon sizes snap to 16 / 20 / 32 / 48', () => {
    expect(hits((t) => /\bsize=\{(11|12|13|14|18|22|24|28|56)\}/.test(t))).toEqual([])
  })
  it('icon className sizes stay on the 16 / 20 / 32 scale', () => {
    expect(hits((t) => /\b(?:w|h)-(?:2\.5|3|3\.5|6|7|8)\b/.test(t) && !/\bw-8\b/.test(t) && !t.startsWith('<DynamicIcon'))).toEqual([])
  })
  it('App wraps the tree in the icon defaults provider', () => {
    const app = readFileSync(join(SRC, 'App.jsx'), 'utf8')
    expect(app).toMatch(/import\s*\{[^}]*ICON_DEFAULTS[^}]*\}\s*from\s*'\.\/constants\/icons'/)
    expect(app).toMatch(/<IconContext\.Provider value=\{ICON_DEFAULTS\}>/)
  })
  it('icons are never muted/faint coloured', () => {
    expect(hits((t) => /text-\[var\(--text-(muted|faint)\)\]/.test(t))).toEqual([])
  })
})
