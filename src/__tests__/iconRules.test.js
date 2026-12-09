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

function hits(test) {
  const out = []
  for (const { p, rel } of files) {
    readFileSync(p, 'utf8')
      .split('\n')
      .forEach((line, i) => {
        if (test(line)) out.push(`src/${rel}:${i + 1}`)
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
    expect(hits((l) => /weight=(?:"|\{['"`])(bold|duotone|light)/.test(l))).toEqual([])
  })
  it('icon sizes snap to 16 / 20 / 32 / 48', () => {
    expect(hits((l) => /\bsize=\{(11|12|13|14|18|22|24|28|56)\}/.test(l))).toEqual([])
  })
  it('icons are never muted/faint coloured', () => {
    expect(hits((l) => /size=/.test(l) && /text-\[var\(--text-(muted|faint)\)\]/.test(l))).toEqual([])
  })
})
