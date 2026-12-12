import { describe, test, expect, vi, beforeEach } from 'vitest'

// Thenable chainable query builder (same shape as chatSync.test.js).
let result
let builder
vi.mock('../lib/supabase', () => ({
  supabase: {
    from: vi.fn((table) => {
      builder.table = table
      return builder
    }),
  },
}))
vi.mock('../utils/logger', () => ({ logError: vi.fn() }))

import {
  rowToProject, projectToRow, fetchProjects, insertProject, updateProject, deleteProject,
} from '../lib/projectSync'

const makeBuilder = () => {
  const b = {
    table: null,
    select: vi.fn(() => b),
    eq: vi.fn(() => b),
    order: vi.fn(() => b),
    insert: vi.fn(() => b),
    update: vi.fn(() => b),
    delete: vi.fn(() => b),
    then: (resolve) => resolve(result),
  }
  return b
}

beforeEach(() => {
  result = { data: [], error: null }
  builder = makeBuilder()
})

const row = {
  id: 'p1', owner_id: 'u1', name: 'Launch', goal: 'Ship it', instructions: 'Be terse',
  archived_at: '2026-12-11T09:00:00.000Z',
  created_at: '2026-12-10T10:00:00.000Z', updated_at: '2026-12-11T10:00:00.000Z',
}

describe('row mapping', () => {
  test('rowToProject maps owner_id and archived_at to camelCase', () => {
    expect(rowToProject(row)).toEqual({
      id: 'p1', ownerId: 'u1', name: 'Launch', goal: 'Ship it', instructions: 'Be terse',
      archivedAt: '2026-12-11T09:00:00.000Z',
      created_at: row.created_at, updated_at: row.updated_at,
    })
  })

  test('projectToRow round-trips and a live project has a null archived_at', () => {
    expect(projectToRow(rowToProject(row))).toEqual(row)
    expect(projectToRow({ ...rowToProject(row), archivedAt: null }).archived_at).toBeNull()
  })
})

describe('reads', () => {
  test('fetchProjects queries projects ordered by updated_at desc', async () => {
    result = { data: [row], error: null }
    const res = await fetchProjects()
    expect(builder.table).toBe('projects')
    expect(builder.order).toHaveBeenCalledWith('updated_at', { ascending: false })
    expect(res.ok).toBe(true)
    expect(res.data[0].ownerId).toBe('u1')
  })

  test('fetchProjects resolves { ok:false } on error', async () => {
    result = { data: null, error: { message: 'boom' } }
    expect((await fetchProjects()).ok).toBe(false)
  })
})

describe('writes never throw', () => {
  test('insertProject sends the row to projects', async () => {
    expect(await insertProject(row)).toEqual({ ok: true })
    expect(builder.table).toBe('projects')
    expect(builder.insert).toHaveBeenCalledWith(row)
  })

  test('updateProject patches by id', async () => {
    expect((await updateProject('p1', { name: 'X' })).ok).toBe(true)
    expect(builder.update).toHaveBeenCalledWith({ name: 'X' })
    expect(builder.eq).toHaveBeenCalledWith('id', 'p1')
  })

  test('deleteProject deletes by id', async () => {
    expect((await deleteProject('p1')).ok).toBe(true)
    expect(builder.delete).toHaveBeenCalled()
    expect(builder.eq).toHaveBeenCalledWith('id', 'p1')
  })

  test('errors resolve { ok:false } instead of throwing', async () => {
    result = { data: null, error: { message: 'denied' } }
    expect((await insertProject(row)).ok).toBe(false)
    expect((await updateProject('p1', {})).ok).toBe(false)
    expect((await deleteProject('p1')).ok).toBe(false)
  })

  test('a thrown client error is caught', async () => {
    builder.insert = vi.fn(() => { throw new Error('network') })
    const res = await insertProject(row)
    expect(res.ok).toBe(false)
  })
})
