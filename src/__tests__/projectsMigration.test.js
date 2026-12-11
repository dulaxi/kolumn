// Static checks on the Projects migration. There is no database in Vitest, so
// these read the SQL as text and pin the invariants later tasks rely on.
import { test, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const sql = readFileSync('supabase/migrations/2026-12-11-projects.sql', 'utf8')

test('a chat has at most one place', () => expect(sql).toMatch(/num_nonnulls\(board_id, project_id\) <= 1/))
test('context file has at most one scope', () => expect(sql).toMatch(/num_nonnulls\(project_id, board_id\) <= 1/))
test('deleting a project keeps its boards and chats', () => {
  // boards.project_id and chat_threads.project_id
  expect(sql.match(/project_id uuid references public\.projects\(id\) on delete set null/g)).toHaveLength(2)
})
test('RLS is on for every new table', () => {
  for (const t of ['projects', 'context_files']) expect(sql).toContain(`alter table public.${t} enable row level security`)
})
test('chat_threads place is checked against what the user can see', () => {
  expect(sql).toMatch(/chat_threads[\s\S]*with check[\s\S]*can_see_project\(project_id\)/)
})
test('schema.sql carries the same objects', () => {
  const schema = readFileSync('supabase/schema.sql', 'utf8')
  for (const s of ['create table public.projects', 'create table public.context_files', 'function public.can_see_project']) expect(schema).toContain(s)
})
