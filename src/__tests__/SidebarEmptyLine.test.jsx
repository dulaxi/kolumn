// An empty sidebar section says so (owner, 2026-12-14; claude.ai's empty
// section, measured): 12px w450 in the heading's grey, under the heading.
import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import SidebarEmptyLine from '../components/layout/SidebarEmptyLine'

describe('SidebarEmptyLine', () => {
  test('says "Nothing here yet" when the section has no boards', () => {
    render(<SidebarEmptyLine />)
    const line = screen.getByText('Nothing here yet')
    expect(line.className).toContain('text-caption')
    expect(line.className).toContain('font-[450]')
    expect(line.className).toContain('text-[var(--text-secondary)]')
  })

  test('says "All pinned" when every board in it is pinned', () => {
    // Its boards show under Pinned instead (owner, 2026-12-15).
    render(<SidebarEmptyLine allPinned />)
    expect(screen.getByText('All pinned')).toBeTruthy()
  })

  test('the Boards and workspace sections show it when their list is empty, not while boards load', () => {
    const s = readFileSync(join(__dirname, '..', 'components/layout/Sidebar.jsx'), 'utf8')
    expect(s).toContain('{!boardsLoading && personalBoards.length === 0 && <SidebarEmptyLine allPinned={personalAll.length > 0} />')
    expect(s).toContain('{!boardsLoading && wsBoards.length === 0 && <SidebarEmptyLine allPinned={wsAll.length > 0} />')
  })
})
