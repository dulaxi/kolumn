// Owner-picked rule-break fixes, rows 35–47 of pick sheet 2
// (Task 8b, 2026-12-10; DESIGN.md). The type/leading/spacing rows (35–38,
// 40, 45–47) are pinned by the design-system guards: their allow-list
// entries were removed, so any of those values coming back fails there.
import { describe, test, expect, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cleanup } from '@testing-library/react'
import { ALLOW_LIST } from './designSystemAllowList'

afterEach(() => cleanup())

const src = (p) => readFileSync(resolve(__dirname, '..', p), 'utf8')
const css = src('index.css')
const block = (sel) => {
  const i = css.indexOf(`${sel} {`)
  return css.slice(i, css.indexOf('\n}', i))
}
const tokenIn = (sel, name) => new RegExp(`${name}:\\s*([^;]+);`).exec(block(sel))?.[1].trim()

describe('Task 8b rule-break fixes', () => {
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

  test('39/44/47 · no allow-list entry still waits on an owner pick', () => {
    expect(ALLOW_LIST.filter((e) => /fix pending owner pick|remove in cleanup/.test(e.reason))).toEqual([])
    const tooltip = ALLOW_LIST.find((e) => e.file === 'components/ui/Tooltip.jsx' && e.value === 'py-[3px]')
    expect(tooltip.reason).toBe('claude.ai measured 3/8, owner 2026-12-10')
    const deferred = ALLOW_LIST.filter((e) => e.reason === 'deferred to marketing pass, owner 2026-12-10')
    expect(deferred.reduce((n, e) => n + e.count, 0)).toBe(17)
  })
})
