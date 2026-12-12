// The owner's design-debt picks (2026-12-10, "Use your picks"; DESIGN.md).
// Picks 1, 2 and 6 are docs / regenerated images; the guards' allow-list
// pins pick 4 (its colour entries are gone, so a raw value coming back
// fails designSystemGuards).
import { describe, test, expect, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { render, cleanup } from '@testing-library/react'
import Badge from '../components/ui/Badge'

afterEach(() => cleanup())

const src = (p) => readFileSync(resolve(__dirname, '..', p), 'utf8')
const css = src('index.css')
const block = (sel) => {
  const i = css.indexOf(`${sel} {`)
  return css.slice(i, css.indexOf('\n}', i))
}
const tokenIn = (sel, name) => new RegExp(`${name}:\\s*([^;]+);`).exec(block(sel))?.[1].trim()

describe('design-debt owner picks', () => {
  test('3 · QuickAdd keeps its 10% dim as --overlay-scrim-soft, both themes', () => {
    expect(tokenIn(':root, [data-theme="light"]', '--overlay-scrim-soft')).toBe('rgba(0, 0, 0, 0.10)')
    expect(tokenIn('[data-theme="dark"]', '--overlay-scrim-soft')).toBe('rgba(0, 0, 0, 0.10)')
    const qa = src('components/board/QuickAddBar.jsx')
    expect(qa).toContain('backdropClassName={`bg-[var(--overlay-scrim-soft)] ')
    expect(qa).not.toContain('bg-black/10')
  })

  test('4 · landing art names tokens, not raw ink / black shadows', () => {
    const hero = src('components/landing/HeroAnimation.jsx')
    for (const t of ['var(--chat-input-shadow)', 'var(--shadow-overlay)', 'var(--shadow-dialog)', 'var(--accent-sparkle)', 'var(--color-mauve-cream)']) {
      expect(hero).toContain(t)
    }
    expect(hero).not.toMatch(/rgba\(27,\s*27,\s*24|rgba\(0,\s*0,\s*0|rgba\(244|#D4B8C8/)
    expect(src('pages/LandingPage.jsx')).not.toContain('#1B1B18')
    // FeaturePage's Try-it box dropped its shadow (marketing pass 2026-12-12);
    // whatever shadow it carries must still be a token.
    expect(src('pages/marketing/FeaturePage.jsx')).not.toMatch(/shadow-\[(?!var\()/)
  })

  test('5 · sidebar and picker rows hover on --dur-hover + --ease-hover; --dur-hover-mid is gone', () => {
    for (const f of [
      'components/layout/Sidebar.jsx',
      // SIDEBAR_ROW: SidebarNav, SidebarBoardItem and SidebarProjectItem's row.
      'constants/buttonStyles.js',
      'components/layout/WorkspaceDropdown.jsx',
      'components/layout/WorkspaceSidebar.jsx',
      'components/board/IconPicker.jsx',
    ]) {
      const s = src(f)
      expect(s, f).toContain('transition-colors duration-[var(--dur-hover)] ease-hover')
      expect(s, f).not.toContain('--dur-hover-mid')
    }
    for (const f of ['components/layout/SidebarBoardItem.jsx', 'components/layout/SidebarNav.jsx', 'components/layout/SidebarProjectItem.jsx']) {
      expect(src(f), f).toContain('SIDEBAR_ROW')
    }
    expect(css).not.toContain('--dur-hover-mid')
    expect(src('pages/sandbox/SystemCatalog.jsx')).not.toContain('--dur-hover-mid')
  })

  test('7 · the invitation count pills are <Badge>', () => {
    for (const f of ['components/layout/SidebarNav.jsx', 'components/layout/WorkspaceDropdown.jsx']) {
      const s = src(f)
      expect(s, f).toContain("import Badge from '../ui/Badge'")
      expect(s, f).not.toContain('h-[18px]')
    }
    expect(src('components/layout/SidebarNav.jsx')).toContain('<Badge>{invitationCount}</Badge>')
    expect(src('components/layout/WorkspaceDropdown.jsx').match(/<Badge className="shrink-0">\{invitationCount\}<\/Badge>/g)).toHaveLength(2)
    // A one-digit count is a circle: Badge's min-width is its height.
    const { container } = render(<Badge>1</Badge>)
    expect(container.firstChild.className).toContain('min-w-[18px]')
    expect(container.firstChild.className).toContain('h-[18px]')
  })

  test('catalog-only theme vars live in @theme static, with no string-mention workaround', () => {
    const stat = css.slice(css.indexOf('@theme static {'), css.indexOf('}', css.indexOf('@theme static {')))
    expect(stat).toContain('--color-walnut: #8B7355;')
    expect(src('pages/sandbox/catalogTokens.js')).not.toContain('CATALOG_ONLY_TOKENS')
  })
})
