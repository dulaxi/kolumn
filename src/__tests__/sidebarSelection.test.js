import { describe, it, expect } from 'vitest'
import { selectedRow } from '../components/layout/sidebarSelection'

const pins = [{ kind: 'project', id: 'p1' }, { kind: 'board', id: 'b1' }]
const base = { search: '', activeBoardId: null, pins }

describe('selectedRow', () => {
  it('a pinned project page selects its pin, not the Projects nav', () => {
    expect(selectedRow({ ...base, pathname: '/projects/p1' })).toEqual({ kind: 'pin', id: 'p1' })
  })
  it('an unpinned project page selects the Projects nav', () => {
    expect(selectedRow({ ...base, pathname: '/projects/p2' })).toEqual({ kind: 'nav', id: 'projects' })
  })
  it('the projects list selects the Projects nav', () => {
    expect(selectedRow({ ...base, pathname: '/projects' })).toEqual({ kind: 'nav', id: 'projects' })
  })
  it('boards with an active board selects that board', () => {
    expect(selectedRow({ ...base, pathname: '/boards', activeBoardId: 'b1' })).toEqual({ kind: 'board', id: 'b1' })
  })
  it('no board row for __all__ or null', () => {
    expect(selectedRow({ ...base, pathname: '/boards', activeBoardId: '__all__' })).toBeNull()
    expect(selectedRow({ ...base, pathname: '/boards', activeBoardId: null })).toBeNull()
  })
  it('other routes select nothing', () => {
    expect(selectedRow({ ...base, pathname: '/chat', activeBoardId: 'b1' })).toBeNull()
  })
  it('tolerates missing pins', () => {
    expect(selectedRow({ pathname: '/projects/p1', search: '', activeBoardId: null })).toEqual({ kind: 'nav', id: 'projects' })
  })
})
