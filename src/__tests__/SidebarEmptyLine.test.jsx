// An empty sidebar section says so (owner, 2026-12-14; claude.ai's empty
// section, measured): 12px w450 in the heading's grey, under the heading.
import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import SidebarEmptyLine from '../components/layout/SidebarEmptyLine'

describe('SidebarEmptyLine', () => {
  test('says "Nothing here yet" when every board shows', () => {
    render(<SidebarEmptyLine show="all" />)
    const line = screen.getByText('Nothing here yet')
    expect(line.className).toContain('text-caption')
    expect(line.className).toContain('font-[450]')
    expect(line.className).toContain('text-[var(--text-secondary)]')
  })

  test('says "No pinned boards" when the list shows pinned only', () => {
    render(<SidebarEmptyLine show="pinned" />)
    expect(screen.getByText('No pinned boards')).toBeTruthy()
  })

  test('the Boards and workspace sections show it when their list is empty, not while boards load', () => {
    const s = readFileSync(join(__dirname, '..', 'components/layout/Sidebar.jsx'), 'utf8')
    expect(s).toContain('{!boardsLoading && personalBoards.length === 0 && <SidebarEmptyLine show={boardShow} />')
    expect(s).toContain('{!boardsLoading && wsBoards.length === 0 && <SidebarEmptyLine show={boardShow} />')
  })
})
