import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { IconContext, Bell } from '@phosphor-icons/react'
import { ICON_DEFAULTS } from '../constants/icons'
import { parse } from '@babel/parser'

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
    if (!names.has(m[1]) && !/Icon$/.test(m[1])) continue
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

// Wrapper colour: an icon with no colour of its own inherits currentColor, so
// `<button className="text-[var(--text-muted)]"><Bell /></button>` greys the
// icon though no icon tag says so. Walk the JSX: a wrapper whose rest-state
// class is muted/faint and whose content is only icons (no text) is a hit.
// A nested element that sets a colour, or any class we can't read (a
// constant, a style prop), stops the walk. Landing art is out of scope.
const MUTED_REST = /(^|[\s'"`{])text-\[var\(--text-(muted|faint)\)\]/
const SETS_COLOUR = /text-\[var\(|text-(white|black|inherit)\b/

function wrapperHits() {
  const out = []
  for (const { p, rel } of files) {
    if (/^components\/landing\//.test(rel)) continue
    const src = readFileSync(p, 'utf8')
    const icons = iconNames(src)
    const ast = parse(src, { sourceType: 'module', plugins: ['jsx'] })
    const name = (el) => el.openingElement.name.name
    const attr = (el, n) => el.openingElement.attributes.find((a) => a.name?.name === n)
    const cls = (el) => {
      const a = attr(el, 'className')
      return a?.value ? src.slice(a.value.start, a.value.end) : ''
    }
    // Icons chosen at runtime (`const [ActionIcon] = VISUALS[action]`) are
    // never imported by name; by convention their variable ends in Icon.
    const isIcon = (n) => n.type === 'JSXElement' && (icons.has(name(n)) || /Icon$/.test(name(n) || ''))
    const visit = (n, fn) => {
      if (!n || typeof n.type !== 'string') return
      fn(n)
      for (const k in n) {
        if (k === 'loc') continue
        const v = n[k]
        if (Array.isArray(v)) v.forEach((x) => visit(x, fn))
        else if (v && typeof v.type === 'string') visit(v, fn)
      }
    }
    visit(ast.program, (n) => {
      if (n.type !== 'JSXElement' || isIcon(n) || attr(n, 'data-icon-exempt')) return
      if (!MUTED_REST.test(cls(n))) return
      let text = false
      let icon = false
      // Inside {…}: JSX goes back to scan (never into its attributes, whose
      // class strings aren't visible text); any other string is text.
      const expr = (x) => {
        if (!x || typeof x.type !== 'string') return
        if (x.type === 'JSXElement' || x.type === 'JSXFragment') return scan(x)
        if (x.type === 'StringLiteral' || x.type === 'TemplateLiteral') { text = true; return }
        for (const k in x) {
          if (k === 'loc') continue
          const v = x[k]
          if (Array.isArray(v)) v.forEach(expr)
          else if (v && typeof v.type === 'string') expr(v)
        }
      }
      const scan = (c) => {
        if (c.type === 'JSXText') { if (c.value.trim()) text = true; return }
        if (c.type === 'JSXFragment') return c.children.forEach(scan)
        if (c.type === 'JSXExpressionContainer') return expr(c.expression)
        if (c.type !== 'JSXElement' || attr(c, 'data-icon-exempt')) return
        const c2 = cls(c)
        if (isIcon(c)) { if (!SETS_COLOUR.test(c2)) icon = true; return }
        if (SETS_COLOUR.test(c2) || (c2 && !c2.startsWith('"')) || attr(c, 'style')) return
        c.children.forEach(scan)
      }
      n.children.forEach(scan)
      if (icon && !text) out.push(`src/${rel}:${n.loc.start.line}`)
    })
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
  // DESIGN.md §5 (owner pick 2026-12-10, sheet 2 rows 18 + 26): menus and
  // the settings nav use 20px icons, as claude.ai's do; every other in-row
  // icon stays 16px. Narrow on purpose: only these two surfaces move.
  it('menus and settings nav use 20px icons; other in-row icons stay 16px', () => {
    const menu = readFileSync(join(SRC, 'components/ui/Menu.jsx'), 'utf8')
    expect(menu).toMatch(/\[&>svg\]:size-5/)
    expect(menu).toMatch(/style=\{\{ width: 20, height: 20 \}\}/)
    // No Menu.Item caller hands its icon a 16px size (the slot would win,
    // but the source would lie about the size).
    const small = /\bsize=\{16\}|\b(?:w|h)-4\b/
    const out = []
    for (const { p, rel } of files) {
      const src = readFileSync(p, 'utf8')
      for (const m of src.matchAll(/<Menu\.(?:Item|Sub)\b[^>]*?icon=\{(<[^}]*?\/>)\}/gs)) {
        if (small.test(m[1])) out.push(`src/${rel}:${src.slice(0, m.index).split('\n').length}`)
      }
    }
    const board = readFileSync(join(SRC, 'components/board/BoardSelector.jsx'), 'utf8')
    const actions = board.slice(board.indexOf('const BOARD_MENU_ACTIONS'), board.indexOf('}\n', board.indexOf('const BOARD_MENU_ACTIONS')))
    if (small.test(actions)) out.push('src/components/board/BoardSelector.jsx BOARD_MENU_ACTIONS')
    expect(out).toEqual([])
    const settings = readFileSync(join(SRC, 'components/settings/SettingsModal.jsx'), 'utf8')
    expect(settings).toMatch(/<ActiveIcon weight=/)
    // Other rows keep 16: ListRow's icon slot.
    expect(readFileSync(join(SRC, 'components/ui/ListRow.jsx'), 'utf8')).toMatch(/shrink-0 w-4 h-4 flex items-center justify-center/)
  })
  it('icons are never muted/faint coloured', () => {
    expect(hits((t) => /text-\[var\(--text-(muted|faint)\)\]/.test(t))).toEqual([])
  })
  it('icons are not greyed by a muted/faint wrapper either', () => {
    expect(wrapperHits()).toEqual([])
  })
})
