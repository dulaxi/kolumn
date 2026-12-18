// Static checks on the profile_pictures migration (no database in Vitest).
import { test, expect, describe } from 'vitest'
import { readFileSync } from 'node:fs'
import { STYLE_IDS } from '../components/ui/profilePicture/styles'
import { PICTURE_COLOURS } from '../components/ui/profilePicture/colours'
import { SEED_LIMIT } from '../lib/profilePicture'

const files = {
  migration: readFileSync('supabase/migrations/2026-12-17-profile-pictures.sql', 'utf8'),
  schema: readFileSync('supabase/schema.sql', 'utf8'),
}
const list = (xs) => xs.map((x) => `'${x}'`).join(', ')

describe.each(Object.entries(files))('%s', (_name, sql) => {
  test('has the table, keyed to auth.users with cascade', () => {
    expect(sql).toMatch(/create table (if not exists )?public\.profile_pictures \(/)
    expect(sql).toMatch(/user_id uuid primary key references auth\.users\(id\) on delete cascade/)
  })
  test('style check lists exactly STYLE_IDS, in order', () => {
    expect(sql).toContain(`check (style in (${list(STYLE_IDS)}))`)
  })
  test('colour check lists exactly the picture colours', () => {
    expect(sql).toContain(`check (colour in (${list(PICTURE_COLOURS.map((c) => c.name))}))`)
  })
  test('seed is bounded by SEED_LIMIT', () => {
    expect(sql).toContain(`check (seed >= 0 and seed < ${SEED_LIMIT})`)
  })
  test('RLS on, one owner-only policy, no open reads', () => {
    expect(sql).toContain('alter table public.profile_pictures enable row level security')
    expect(sql.match(/create policy "[^"]+" on public\.profile_pictures/g)).toEqual([
      'create policy "profile_pictures_owner" on public.profile_pictures',
    ])
    expect(sql).toMatch(
      /create policy "profile_pictures_owner" on public\.profile_pictures\s+for all\s+using \(user_id = \(select auth\.uid\(\)\)\)\s+with check \(user_id = \(select auth\.uid\(\)\)\);/,
    )
    // schema.sql has unrelated open-read policies, so look only at this table's
    const mine = sql.match(/create policy "profile_pictures_owner"[^;]*;/)[0]
    expect(mine).not.toMatch(/using \(true\)/)
  })
})

test('schema.sql puts the table after profiles', () => {
  const s = files.schema
  expect(s.indexOf('public.profile_pictures (')).toBeGreaterThan(s.indexOf('create table public.profiles'))
  expect(s.indexOf('public.profile_pictures (')).toBeLessThan(s.indexOf('create table public.workspaces'))
})
