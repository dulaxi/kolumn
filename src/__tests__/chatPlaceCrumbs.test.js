import { describe, test, expect, vi } from 'vitest'
import { isValidElement } from 'react'
import { placeCrumbs } from '../lib/chatPlaceCrumbs'

const boards = {
  b1: { id: 'b1', name: 'Launch board', icon: 'rocket', project_id: 'p1' },
  b2: { id: 'b2', name: 'Loose board', icon: null, project_id: null },
  b3: { id: 'b3', name: 'Orphan', icon: null, project_id: 'gone' },
}
const projects = { p1: { id: 'p1', name: 'Q3 Launch' } }

describe('placeCrumbs', () => {
  test('a board chat in a project: project / board / title, back to the board panel', () => {
    const onBack = vi.fn()
    const { items, backTo } = placeCrumbs(
      { id: 't1', title: 'Plan the week', boardId: 'b1' },
      { boards, projects },
      { onBack },
    )
    expect(items).toHaveLength(3)
    expect(items[0]).toMatchObject({ label: 'Q3 Launch', href: '/projects/p1' })
    expect(isValidElement(items[1].label)).toBe(true)
    expect(items[1].onClick).toBe(onBack)
    expect(items[2]).toEqual({ label: 'Plan the week' })
    expect(backTo).toBe('/boards?board=b1&panel=1&thread=t1')
  })

  test('a board chat outside a project skips the project crumb', () => {
    const { items, backTo } = placeCrumbs({ id: 't2', title: 'x', boardId: 'b2' }, { boards, projects })
    expect(items).toHaveLength(2)
    expect(backTo).toBe('/boards?board=b2&panel=1&thread=t2')
  })

  test("a board chat whose project isn't in the store skips the project crumb", () => {
    const { items } = placeCrumbs({ id: 't3', title: 'x', boardId: 'b3' }, { boards, projects })
    expect(items).toHaveLength(2)
  })

  test('a project chat: project / title, no way back', () => {
    const { items, backTo } = placeCrumbs({ id: 't4', title: 'Kickoff', projectId: 'p1' }, { boards, projects })
    expect(items).toHaveLength(2)
    expect(items[0]).toMatchObject({ label: 'Q3 Launch', href: '/projects/p1' })
    expect(items[1]).toEqual({ label: 'Kickoff' })
    expect(backTo).toBeNull()
  })

  test("a board chat whose board isn't in the store gives nothing", () => {
    expect(placeCrumbs({ id: 't5', title: 'x', boardId: 'nope' }, { boards, projects })).toEqual({ items: [], backTo: null })
  })

  test("a project chat whose project isn't in the store, or a placeless chat, gives nothing", () => {
    expect(placeCrumbs({ id: 't6', title: 'x', projectId: 'nope' }, { boards, projects })).toEqual({ items: [], backTo: null })
    expect(placeCrumbs({ id: 't7', title: 'x' }, { boards, projects })).toEqual({ items: [], backTo: null })
    expect(placeCrumbs(null, { boards, projects })).toEqual({ items: [], backTo: null })
  })

  test('the project crumb navigates in-app through onNavigate', () => {
    const onNavigate = vi.fn()
    const preventDefault = vi.fn()
    const { items } = placeCrumbs({ id: 't4', title: 'k', projectId: 'p1' }, { boards, projects }, { onNavigate })
    items[0].onClick({ preventDefault })
    expect(preventDefault).toHaveBeenCalled()
    expect(onNavigate).toHaveBeenCalledWith('/projects/p1')
  })
})
