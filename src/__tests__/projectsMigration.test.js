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
  expect(sql).toMatch(/before insert or update of board_id, project_id on public\.chat_threads/)
  expect(sql).toMatch(/can_see_project\(new\.project_id\)/)
  expect(sql).toMatch(/new\.board_id not in \(select public\.get_my_visible_board_ids\(\)\)/)
})
test('the place is only re-checked when it changes, not on every update', () => {
  expect(sql).toMatch(/prev_board := old\.board_id;\s+prev_project := old\.project_id;/)
  expect(sql).toMatch(/not \(had_row and new\.board_id is not distinct from prev_board\)/)
  expect(sql).toMatch(/not \(had_row and new\.project_id is not distinct from prev_project\)/)
  // the policy itself is the plain owner rule again
  expect(sql).toMatch(/create policy "chat_threads_owner"[^;]*with check \(user_id = \(select auth\.uid\(\)\)\);/)
})
test('an upsert of an existing chat (BEFORE INSERT) compares against the stored place', () => {
  // chatSync saves threads with upsert; BEFORE INSERT fires before the conflict
  // resolves, so the insert branch must look up the existing row.
  expect(sql).toMatch(/select t\.board_id, t\.project_id into prev_board, prev_project\s+from public\.chat_threads t where t\.id = new\.id;\s+had_row := found;/)
})
test('a context file row can only point into the uploader\'s own folder', () => {
  expect(sql).toMatch(/context_files_insert[\s\S]*split_part\(storage_path, '\/', 1\) = \(select auth\.uid\(\)\)::text/)
  expect(sql).toMatch(/storage_path text not null unique/)
})
test('a new project is readable by its owner straight away (insert-returning)', () => {
  expect(sql).toMatch(/"projects_select"[\s\S]*?using \(owner_id = \(select auth\.uid\(\)\) or public\.can_see_project\(id\)\)/)
})
test('board visibility includes workspace boards, like the boards read policy', () => {
  expect(sql).toMatch(/function public\.get_my_visible_board_ids\(\)[\s\S]*?workspace_members[\s\S]*?\$\$;/)
  expect(sql).toMatch(/function public\.can_see_project[\s\S]*?get_my_visible_board_ids\(\)[\s\S]*?\$\$;/)
  // every board check added by this migration uses the visible-boards helper
  expect(sql).not.toMatch(/get_my_board_ids\(\)/)
})
test('schema.sql mirrors the fixes', () => {
  const schema = readFileSync('supabase/schema.sql', 'utf8')
  for (const s of [
    'function public.get_my_visible_board_ids',
    'function public.check_chat_thread_place',
    'from public.chat_threads t where t.id = new.id;',
    "split_part(storage_path, '/', 1) = (select auth.uid())::text",
    'storage_path text not null unique',
    'using (owner_id = (select auth.uid()) or public.can_see_project(id))',
  ]) expect(schema).toContain(s)
})
test('schema.sql carries the same objects', () => {
  const schema = readFileSync('supabase/schema.sql', 'utf8')
  for (const s of ['create table public.projects', 'create table public.context_files', 'function public.can_see_project']) expect(schema).toContain(s)
})
test('no policy is altered by a name the live DB may not have', () => {
  // alter policy aborts the whole migration when the name is missing; the
  // boards policies are dropped (if exists) and recreated instead.
  expect(sql).not.toMatch(/alter policy/i)
  expect(sql).toMatch(/drop policy if exists "Authenticated users can create boards" on public\.boards;\s+create policy "Authenticated users can create boards"\s+on public\.boards for insert\s+to authenticated\s+with check \(\s+owner_id = \(select auth\.uid\(\)\)\s+and \(project_id is null or exists/)
  expect(sql).toMatch(/drop policy if exists "Board owners can update boards" on public\.boards;\s+create policy "Board owners can update boards"\s+on public\.boards for update\s+to authenticated\s+using \(owner_id = \(select auth\.uid\(\)\)\)\s+with check \(\s+owner_id = \(select auth\.uid\(\)\)\s+and \(project_id is null or exists/)
})
test('schema.sql states the boards insert/update policies as the migration leaves them', () => {
  const schema = readFileSync('supabase/schema.sql', 'utf8')
  expect(schema).toMatch(/create policy "Board owners can update boards"\s+on public\.boards for update\s+to authenticated\s+using \(owner_id = \(select auth\.uid\(\)\)\)\s+with check \(\s+owner_id = \(select auth\.uid\(\)\)\s+and \(project_id is null or exists/)
  expect(schema).toMatch(/create policy "Authenticated users can create boards"\s+on public\.boards for insert\s+to authenticated\s+with check \(\s+owner_id = \(select auth\.uid\(\)\)\s+and \(project_id is null or exists/)
})
