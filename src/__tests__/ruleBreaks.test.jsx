// Owner-picked rule-break fixes and calls, rows 35–50 of pick sheet 2
// (Task 8b, 2026-12-10; DESIGN.md). The type/leading/spacing rows (35–38,
// 40, 45–47) are pinned by the design-system guards: their allow-list
// entries were removed, so any of those values coming back fails there.
import { describe, test, expect, afterEach } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { render, screen, cleanup } from '@testing-library/react'
import Switch from '../components/ui/Switch'
import MarkdownRenderer from '../components/chat/MarkdownRenderer'
import { ALLOW_LIST } from './designSystemAllowList'

afterEach(() => cleanup())

const src = (p) => readFileSync(resolve(__dirname, '..', p), 'utf8')
const css = src('index.css')
const block = (sel) => {
  const i = css.indexOf(`${sel} {`)
  return css.slice(i, css.indexOf('\n}', i))
}
const tokenIn = (sel, name) => new RegExp(`${name}:\\s*([^;]+);`).exec(block(sel))?.[1].trim()
const light = (n) => tokenIn(':root, [data-theme="light"]', n)
const dark = (n) => tokenIn('[data-theme="dark"]', n)

describe('Task 8b rule-break fixes and calls', () => {
  test('41 · one --sidebar-w token sizes the sidebar and offsets the main column', () => {
    expect(tokenIn(':root', '--sidebar-w')).toBe('287px')
    for (const f of ['Sidebar', 'SidebarFallback', 'RouteLoadingShell']) {
      const s = src(`components/layout/${f}.jsx`)
      expect(s, f).toContain('w-(--sidebar-w)')
      expect(s, f).not.toContain('287px')
    }
    const app = src('components/layout/AppLayout.jsx')
    expect(app).toContain('ml-(--sidebar-w)')
    expect(app).not.toContain('287px')
  })

  test('42 · every backdrop dims with --overlay-backdrop', () => {
    for (const f of ['components/ui/Modal.jsx', 'components/ui/Popover.jsx', 'pages/BoardsPage.jsx', 'components/board/IconPicker.jsx']) {
      const s = src(f)
      expect(s, f).toContain('bg-[var(--overlay-backdrop)]')
      expect(s, f).not.toContain('bg-black/50')
    }
  })

  test('48 · switch off track is 20% ink in both themes, 35% on hover', () => {
    expect(light('--switch-track-off')).toBe('rgba(27, 27, 24, 0.20)')
    expect(dark('--switch-track-off')).toBe('rgba(240, 237, 232, 0.20)')
    expect(light('--switch-track-off-hover')).toBe('rgba(27, 27, 24, 0.35)')
    expect(dark('--switch-track-off-hover')).toBe('rgba(240, 237, 232, 0.35)')
    const { rerender } = render(<Switch checked={false} aria-label="s" />)
    const track = screen.getByRole('switch')
    expect(track.className).toContain('bg-[var(--switch-track-off)]')
    expect(track.className).toContain('enabled:hover:bg-[var(--switch-track-off-hover)]')
    rerender(<Switch checked aria-label="s" />)
    expect(screen.getByRole('switch').className).not.toContain('--switch-track-off-hover')
  })

  test('49 · chat fenced code is a CodeBlock with its language; inline code is unchanged', () => {
    const { container } = render(<MarkdownRenderer content={'Try `npm test`:\n\n```js\nconst x = 1\n```'} />)
    expect(screen.getByText('js')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copy code' })).toBeInTheDocument()
    const pres = container.querySelectorAll('pre')
    expect(pres).toHaveLength(1)
    expect(pres[0].textContent).toBe('const x = 1')
    expect(pres[0].closest('.rounded-xl')).not.toBeNull()
    const inline = screen.getByText('npm test')
    expect(inline.tagName).toBe('CODE')
    expect(inline.className).toContain('bg-[var(--surface-raised)]')
  })

  test('39/44/47 · no allow-list entry still waits on an owner pick', () => {
    expect(ALLOW_LIST.filter((e) => /fix pending owner pick|remove in cleanup/.test(e.reason))).toEqual([])
    const tooltip = ALLOW_LIST.find((e) => e.file === 'components/ui/Tooltip.jsx' && e.value === 'py-[3px]')
    expect(tooltip.reason).toBe('claude.ai measured 3/8, owner 2026-12-10')
    const deferred = ALLOW_LIST.filter((e) => e.reason === 'deferred to marketing pass, owner 2026-12-10')
    // The 17 landing-art colours went onto tokens (Task 5, owner pick 4).
    expect(deferred).toEqual([])
  })
})

describe('Task 8b fix · marketing nav height', () => {
  test('--mk-nav-h is the bar height (68 phone, 84 from 640, 88 from 1104) and both consumers use it', () => {
    expect(tokenIn(':root', '--mk-nav-h')).toBe('68px')
    expect(css).toMatch(/@media \(min-width: 640px\) \{\s*:root \{ --mk-nav-h: 84px; \}/)
    expect(css).toMatch(/:root \{\s*@variant nav-desktop \{ --mk-nav-h: 88px; \}/)
    const nav = src('components/marketing/MarketingNav.jsx')
    expect(nav).toContain('py-4 sm:py-6')
    // the open-menu toggle sits at the bar's padding, so it doesn't jump
    expect(nav).toContain('fixed top-4 sm:top-6')
    expect(nav).not.toContain('top-[18px]')
    expect(nav).toContain('top-(--mk-nav-h)')
    expect(src('components/marketing/CompareTable.jsx')).toContain('sticky top-(--mk-nav-h)')
  })

  test('no marketing file hard-codes the old bar height', () => {
    const files = [
      'components/marketing/MarketingNav.jsx',
      'components/marketing/CompareTable.jsx',
      ...readdirSync(resolve(__dirname, '..', 'components/marketing')).map((f) => `components/marketing/${f}`),
      ...readdirSync(resolve(__dirname, '..', 'pages/marketing')).map((f) => `pages/marketing/${f}`),
    ].filter((f) => /\.jsx?$/.test(f))
    for (const f of files) expect(src(f), f).not.toMatch(/top-\[(72|84)px\]/)
  })
})
