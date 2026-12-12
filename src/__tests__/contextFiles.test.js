import { describe, test, expect, vi, beforeEach } from 'vitest'

let insertResult
let remove
let upload
let fromCalls
vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'u1' } } })) },
    storage: { from: vi.fn(() => ({ upload, remove })) },
    from: vi.fn((table) => {
      const b = {
        table,
        select: vi.fn(() => b),
        insert: vi.fn((row) => { fromCalls.push(row); return b }),
        single: vi.fn(async () => insertResult),
        eq: vi.fn(() => b),
        is: vi.fn(() => b),
        order: vi.fn(() => b),
        delete: vi.fn(() => b),
        then: (resolve) => resolve(insertResult),
      }
      return b
    }),
  },
}))

import {
  validateContextFile, uploadContextFile, deleteContextFile, MAX_CONTEXT_FILE_BYTES,
  subscribeContextFiles, contextFilesVersion,
} from '../lib/contextFiles'

const mk = (name, size, type) => ({ name, size, type })

beforeEach(() => {
  fromCalls = []
  upload = vi.fn(async () => ({ error: null }))
  remove = vi.fn(async () => ({ error: null }))
  insertResult = { data: { id: 'r1' }, error: null }
})

describe('validateContextFile', () => {
  test('limit is 30 MB', () => {
    expect(MAX_CONTEXT_FILE_BYTES).toBe(31457280)
    expect(validateContextFile(mk('a.pdf', 31457280, 'application/pdf'))).toBeNull()
    expect(validateContextFile(mk('a.pdf', 31457281, 'application/pdf'))).toBe('too-large')
  })
  test('exe is a type error', () => {
    expect(validateContextFile(mk('a.exe', 10, 'application/x-msdownload'))).toBe('type')
  })
  test('accepted types pass', () => {
    for (const [n, t] of [
      ['a.pdf', 'application/pdf'],
      ['a.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
      ['a.doc', 'application/msword'],
      ['a.xls', 'application/vnd.ms-excel'],
      ['a.csv', 'text/csv'],
      ['a.txt', 'text/plain'],
      ['a.md', 'text/markdown'],
      ['a.png', 'image/png'],
    ]) expect(validateContextFile(mk(n, 10, t))).toBeNull()
  })
  test('markdown with an empty browser mime is accepted by extension', () => {
    expect(validateContextFile(mk('notes.md', 10, ''))).toBeNull()
  })
})

describe('uploadContextFile', () => {
  test('uploads under userId/scope and inserts the row', async () => {
    const res = await uploadContextFile(mk('My file.pdf', 10, 'application/pdf'), { projectId: 'p1' })
    expect(res.ok).toBe(true)
    const path = upload.mock.calls[0][0]
    expect(path).toMatch(/^u1\/project-p1\/[0-9a-f-]+_My_file\.pdf$/)
    expect(fromCalls[0]).toMatchObject({ user_id: 'u1', project_id: 'p1', name: 'My file.pdf', storage_path: path })
  })
  test('user scope', async () => {
    await uploadContextFile(mk('a.pdf', 10, 'application/pdf'), {})
    expect(upload.mock.calls[0][0]).toMatch(/^u1\/user\//)
  })
  test('failed metadata insert removes the storage object', async () => {
    insertResult = { data: null, error: { message: 'rls' } }
    const res = await uploadContextFile(mk('a.pdf', 10, 'application/pdf'), { boardId: 'b1' })
    expect(res.ok).toBe(false)
    expect(remove).toHaveBeenCalledWith([upload.mock.calls[0][0]])
  })
  test('invalid files never upload', async () => {
    const res = await uploadContextFile(mk('a.exe', 10, ''), {})
    expect(res).toMatchObject({ ok: false, error: 'type' })
    expect(upload).not.toHaveBeenCalled()
  })
})

describe('change signal', () => {
  test('a successful upload bumps its scope only and notifies subscribers', async () => {
    const heard = vi.fn()
    const off = subscribeContextFiles(heard)
    const before = contextFilesVersion({ projectId: 'p9' })
    const other = contextFilesVersion({ boardId: 'b9' })
    await uploadContextFile(mk('a.pdf', 10, 'application/pdf'), { projectId: 'p9' })
    expect(contextFilesVersion({ projectId: 'p9' })).toBe(before + 1)
    expect(contextFilesVersion({ boardId: 'b9' })).toBe(other)
    expect(heard).toHaveBeenCalled()
    off()
  })

  test('a failed upload does not bump', async () => {
    insertResult = { data: null, error: { message: 'x' } }
    const before = contextFilesVersion({ projectId: 'p8' })
    await uploadContextFile(mk('a.pdf', 10, 'application/pdf'), { projectId: 'p8' })
    expect(contextFilesVersion({ projectId: 'p8' })).toBe(before)
  })

  test('a successful delete bumps the file scope', async () => {
    insertResult = { data: null, error: null }
    const before = contextFilesVersion({ boardId: 'b7' })
    await deleteContextFile({ id: 'f1', project_id: null, board_id: 'b7', storage_path: 'u1/board-b7/x' })
    expect(contextFilesVersion({ boardId: 'b7' })).toBe(before + 1)
  })
})
