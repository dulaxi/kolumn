// The marketing nav's breakpoints live in index.css's @theme (Tailwind's
// nav-tablet: / nav-desktop: variants) and, for matchMedia, in
// constants/breakpoints.js. CSS can't hand a media-query value to JS, so
// this pins the two copies equal (DESIGN.md §9).
import { describe, test, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { NAV_TABLET_PX, NAV_DESKTOP_PX, NAV_DESKTOP_QUERY } from '../constants/breakpoints'

const SRC = resolve(__dirname, '..')
const css = readFileSync(join(SRC, 'index.css'), 'utf8')
const theme = css.slice(css.indexOf('@theme {'), css.indexOf('\n}\n', css.indexOf('@theme {')))

describe('marketing nav breakpoints', () => {
  test('the @theme breakpoints and the JS mirror agree', () => {
    expect(theme).toContain(`--breakpoint-nav-tablet: ${NAV_TABLET_PX}px;`)
    expect(theme).toContain(`--breakpoint-nav-desktop: ${NAV_DESKTOP_PX}px;`)
    expect(NAV_DESKTOP_QUERY).toBe(`(min-width: ${NAV_DESKTOP_PX}px)`)
  })

  test('--mk-nav-h switches on the nav-desktop variant, not a literal', () => {
    expect(css).toMatch(/:root \{\s*@variant nav-desktop \{ --mk-nav-h: 88px; \}/)
    expect(css).not.toMatch(/@media \(min-width: (834|1104)px\)/)
  })

  test('MarketingNav uses the variants and the shared query', () => {
    const nav = readFileSync(join(SRC, 'components/marketing/MarketingNav.jsx'), 'utf8')
    expect(nav).toContain('nav-desktop:')
    expect(nav).toContain('nav-tablet:')
    expect(nav).toContain('window.matchMedia(NAV_DESKTOP_QUERY)')
  })

  test('no source file writes the nav breakpoints as literals', () => {
    const files = []
    const walk = (d) => {
      for (const f of readdirSync(d)) {
        const p = join(d, f)
        if (statSync(p).isDirectory()) { if (f !== '__tests__') walk(p) } else if (/\.jsx?$/.test(f)) files.push(p)
      }
    }
    walk(SRC)
    for (const f of files) expect(readFileSync(f, 'utf8'), f).not.toMatch(/(?:min|max)-\[(?:834|1104)px\]|min-width: (?:834|1104)px/)
  })
})
