import { describe, it, expect } from 'vitest'
import { projectStats, filterProjects } from '../lib/projectStats'

const project = { id: 'p1', ownerId: 'me', name: 'P', goal: '', archivedAt: null, updated_at: '2026-01-01T00:00:00Z' }
const boards = {
  b2: { id: 'b2', name: 'B', project_id: 'p1' },
  b1: { id: 'b1', name: 'A', project_id: 'p1' },
  b3: { id: 'b3', name: 'Other', project_id: 'p2' },
}
const cards = {
  c1: { id: 'c1', board_id: 'b1', completed: true, updated_at: '2026-03-01T00:00:00Z' },
  c2: { id: 'c2', board_id: 'b1', completed: true, updated_at: '2026-02-01T00:00:00Z' },
  c3: { id: 'c3', board_id: 'b2', completed: false, updated_at: '2026-01-05T00:00:00Z' },
  c4: { id: 'c4', board_id: 'b2', completed: false, updated_at: '2026-01-06T00:00:00Z' },
  c5: { id: 'c5', board_id: 'b2', completed: false, updated_at: '2026-01-07T00:00:00Z' },
  c6: { id: 'c6', board_id: 'b3', completed: true, updated_at: '2027-01-01T00:00:00Z' },
}

describe('projectStats', () => {
  it('summarises 2 boards / 5 cards / 2 done', () => {
    const s = projectStats(project, boards, cards)
    expect(s.boardNames).toBe('A · B')
    expect(s.boards).toHaveLength(2)
    expect(s.done).toBe(2)
    expect(s.total).toBe(5)
    expect(s.lastEdited).toBe('2026-03-01T00:00:00Z')
    expect(s.memberNames).toEqual([])
  })
  it('handles a project with no boards', () => {
    const s = projectStats({ ...project, id: 'none' }, boards, cards)
    expect(s).toMatchObject({ boardNames: '', done: 0, total: 0, lastEdited: project.updated_at })
  })
  it('collects member names from an optional board-members map', () => {
    const s = projectStats(project, boards, cards, {
      b1: [{ profiles: { display_name: 'Ann' } }],
      b2: [{ profiles: { display_name: 'Ann' } }, { profiles: { display_name: 'Bo' } }],
    })
    expect(s.memberNames).toEqual(['Ann', 'Bo'])
  })
})

describe('filterProjects', () => {
  const list = [
    { id: 'a', ownerId: 'me', archivedAt: null },
    { id: 'b', ownerId: 'you', archivedAt: null },
    { id: 'c', ownerId: 'me', archivedAt: '2026-01-01' },
    { id: 'd', ownerId: 'you', archivedAt: '2026-01-01' },
  ]
  const ids = (v) => filterProjects(list, v, 'me').map((p) => p.id)
  it('all excludes archived', () => expect(ids('all')).toEqual(['a', 'b']))
  it('yours', () => expect(ids('yours')).toEqual(['a']))
  it('shared excludes mine and archived', () => expect(ids('shared')).toEqual(['b']))
  it('archived keeps only archived', () => expect(ids('archived')).toEqual(['c', 'd']))
})
