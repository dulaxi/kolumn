// Sidebar hierarchy (owner, 2026-12-14, DESIGN.md §4 Sidebar): page rows at
// w450, 2px apart; list rows under the section headings at w400; 20px above
// each section (8px padding + the heading's 12px margin).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { SIDEBAR_ROW, SIDEBAR_LIST_ROW } from '../constants/buttonStyles'

const src = (f) => readFileSync(join(__dirname, '..', f), 'utf8')

describe('sidebar hierarchy', () => {
  test('page rows are w450, list rows w400, same box otherwise', () => {
    expect(SIDEBAR_ROW).toContain('font-[450]')
    expect(SIDEBAR_LIST_ROW).toContain('font-normal')
    expect(SIDEBAR_LIST_ROW).not.toContain('font-[450]')
    expect(SIDEBAR_LIST_ROW.replace('font-normal', '')).toBe(SIDEBAR_ROW.replace('font-[450]', ''))
  })

  test('board and pinned-project rows use the list row', () => {
    for (const f of ['components/layout/SidebarBoardItem.jsx', 'components/layout/SidebarProjectItem.jsx']) {
      expect(src(f), f).toContain('${SIDEBAR_LIST_ROW} justify-between pl-2 pr-1')
    }
  })

  test('page rows sit 2px apart', () => {
    const nav = src('components/layout/SidebarNav.jsx')
    expect(nav).toContain('flex flex-col gap-0.5')
    expect(nav).not.toContain('flex flex-col gap-px')
  })

  test('each section starts 20px down: pt-2 wrappers, no pt-4', () => {
    const s = src('components/layout/Sidebar.jsx')
    expect(s).not.toContain('flex flex-col pt-4')
    expect(s.match(/flex flex-col pt-2/g)?.length).toBe(4)
  })
})
