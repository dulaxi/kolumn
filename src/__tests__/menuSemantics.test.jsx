// Every menu surface keeps ARIA's menu contract: a menuitem* row always sits
// in a role="menu", and a role="menu" always holds at least one of its own
// rows. Popover's panelRole decides the panel's role, so a surface whose
// rows and panel disagree (a menu row in a dialog, a grid of buttons in a
// menu) fails here.
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import userEvent from '@testing-library/user-event'

vi.mock('../pages/sandbox/indexCssText', () => ({ default: '' }))

import SortFilter from '../components/board/filters/SortFilter'
import PriorityFilter from '../components/board/filters/PriorityFilter'
import DueFilter from '../components/board/filters/DueFilter'
import LabelFilter from '../components/board/filters/LabelFilter'
import AssigneeFilter from '../components/board/filters/AssigneeFilter'
import PriorityMenu from '../components/board/PriorityMenu'
import LabelManagerModal from '../components/board/LabelManagerModal'
import SystemCatalog from '../pages/sandbox/SystemCatalog'
import { useBoardStore } from '../store/boardStore'

const ROWS = '[role="menuitem"],[role="menuitemradio"],[role="menuitemcheckbox"]'

// Returns how many rows it checked, so a surface that never opened (0 rows)
// cannot pass by accident.
function checkMenuSemantics() {
  const rows = [...document.querySelectorAll(ROWS)]
  for (const r of rows) {
    expect(r.closest('[role="menu"]'), `"${r.textContent}" (${r.getAttribute('role')}) has no role="menu" ancestor`).not.toBeNull()
  }
  for (const m of document.querySelectorAll('[role="menu"]')) {
    const own = [...m.querySelectorAll(ROWS)].filter((r) => r.closest('[role="menu"]') === m)
    expect(own.length, `role="menu" with no rows: ${m.outerHTML.slice(0, 120)}`).toBeGreaterThan(0)
  }
  return rows.length
}

afterEach(() => cleanup())

describe('menu surfaces: rows live in menus, menus hold rows', () => {
  const filters = {}
  const cases = [
    ['Sort', () => <SortFilter sortBy="manual" setSortBy={() => {}} />, { name: 'Sort' }],
    ['Priority filter', () => <PriorityFilter filters={filters} setFilters={() => {}} />, { name: /Priority/ }],
    ['Due filter', () => <DueFilter filters={filters} setFilters={() => {}} />, { name: /Due/ }],
    ['Label filter', () => <LabelFilter filters={filters} setFilters={() => {}} labels={[{ text: 'ui', color: 'blue' }]} />, { name: /Label/ }],
    ['Label filter, no labels', () => <LabelFilter filters={filters} setFilters={() => {}} labels={[]} />, { name: /Label/ }],
    ['Assignee filter', () => <AssigneeFilter filters={filters} setFilters={() => {}} assignees={['Ana']} />, { name: /Assignee/ }],
    ['Assignee filter, nobody', () => <AssigneeFilter filters={filters} setFilters={() => {}} assignees={[]} />, { name: /Assignee/ }],
  ]
  test.each(cases)('%s', async (_, ui, trigger) => {
    render(ui())
    await userEvent.click(screen.getByRole('button', trigger))
    expect(checkMenuSemantics()).toBeGreaterThan(0)
  })

  test('multi-select filters are checkboxes, single-select ones radios', async () => {
    render(<PriorityFilter filters={{ priority: ['high'] }} setFilters={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: /Priority/ }))
    expect(screen.getByRole('menuitemcheckbox', { name: /High/ })).toHaveAttribute('aria-checked', 'true')
    cleanup()
    render(<DueFilter filters={{}} setFilters={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: /Due/ }))
    expect(screen.getAllByRole('menuitemradio').length).toBeGreaterThan(0)
  })

  test('PriorityMenu', () => {
    render(<PriorityMenu open onOpenChange={() => {}} value="high" onChange={() => {}}><button type="button">p</button></PriorityMenu>)
    expect(checkMenuSemantics()).toBe(3)
  })

  describe('LabelManagerModal', () => {
    beforeEach(() => {
      useBoardStore.setState({
        cards: {},
        labels: { L1: { id: 'L1', board_id: 'B1', text: 'frontend', color: 'blue', archived_at: null } },
        cardLabels: {},
        _tempIdMap: {},
      })
    })

    test('the options menu is a menu; the colour grids are dialogs', async () => {
      render(<LabelManagerModal open onClose={() => {}} boardId="B1" />)
      await userEvent.click(screen.getByRole('button', { name: /Options for frontend/ }))
      expect(checkMenuSemantics()).toBeGreaterThan(0)
      await userEvent.click(screen.getByRole('button', { name: /Change colour of frontend/ }))
      expect(screen.getByRole('radiogroup', { name: 'Label colour' }).closest('[role="dialog"]')).not.toBeNull()
      checkMenuSemantics()
      await userEvent.click(screen.getByRole('button', { name: 'Choose a colour' }))
      expect(screen.getAllByRole('radiogroup', { name: 'Label colour' }).every((g) => !g.closest('[role="menu"]'))).toBe(true)
      checkMenuSemantics()
    })
  })

  test('the design-system catalog: Menu (with Menu.Sub) and the FilterPills', async () => {
    render(<MemoryRouter><SystemCatalog /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    fireEvent.keyDown(screen.getByRole('menuitem', { name: /Menu.Sub/ }), { key: 'ArrowRight' })
    expect(checkMenuSemantics()).toBeGreaterThan(8)
    for (const name of [/^Priority/, /^Assignee: Me/, 'Filter']) {
      fireEvent.mouseDown(document.body)
      fireEvent.click(screen.getAllByRole('button', { name })[0])
      expect(checkMenuSemantics()).toBeGreaterThan(0)
    }
  })
})
