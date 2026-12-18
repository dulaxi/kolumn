import { describe, test, expect, vi, beforeEach } from 'vitest'

vi.mock('../lib/supabase', () => {
  const { createMockSupabase } = require('./mocks/supabase')
  return { supabase: createMockSupabase() }
})
vi.mock('../utils/logger', () => ({ logError: vi.fn() }))

import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { useBoardStore } from '../store/boardStore'
import { supabase } from '../lib/supabase'
import { ACTIVITY_GROUPS, VERB_PHRASES, activityDetail } from '../constants/activity'

const ROOT = resolve(__dirname, '../..')

// Every action name written to card_activity: the agent's (the MCP edge
// function's card ops and the created row in handlers) and the app's own
// logActivity calls.
function writtenActions() {
  const names = new Set()
  for (const f of ['supabase/functions/mcp/cardOps.ts', 'supabase/functions/mcp/handlers.ts']) {
    for (const m of readFileSync(join(ROOT, f), 'utf8').matchAll(/action: "([a-z_]+)"/g)) names.add(m[1])
  }
  const walk = (dir) => readdirSync(dir).forEach((n) => {
    const p = join(dir, n)
    if (statSync(p).isDirectory()) { if (n !== '__tests__') walk(p); return }
    if (!/\.(js|jsx)$/.test(n)) return
    for (const m of readFileSync(p, 'utf8').matchAll(/logActivity\([^,]+,\s*(?:[^,]*\?\s*)?'([a-z_]+)'(?:\s*:\s*'([a-z_]+)')?/g)) {
      names.add(m[1])
      if (m[2]) names.add(m[2])
    }
  })
  walk(join(ROOT, 'src'))
  return [...names]
}

describe('activity constants', () => {
  test('eight groups cover every logged action exactly once', () => {
    expect(ACTIVITY_GROUPS.map((g) => g.key)).toEqual([
      'created', 'moved', 'edited', 'completed', 'deleted', 'labels', 'files', 'agent',
    ])
    const all = ACTIVITY_GROUPS.flatMap((g) => g.actions)
    expect(new Set(all).size).toBe(all.length) // no action in two groups
    // every action has a verb phrase
    all.forEach((a) => expect(VERB_PHRASES[a], a).toBeTruthy())
  })

  test('every action the app or an agent writes is in a group', () => {
    const grouped = new Set(ACTIVITY_GROUPS.flatMap((g) => g.actions))
    const written = writtenActions()
    // The scan really found both sources.
    expect(written).toEqual(expect.arrayContaining(['moved', 'completed', 'reopened', 'dismissed', 'started', 'outcome', 'failed']))
    for (const a of written) expect(grouped.has(a), `${a} has no activity group`).toBe(true)
  })

  test('an agent move (target title only) reads "to X"; the app\'s "A → B" is kept', () => {
    expect(activityDetail({ action: 'moved', detail: 'Done' })).toBe('to Done')
    expect(activityDetail({ action: 'moved', detail: 'To do → Done' })).toBe('To do → Done')
    expect(activityDetail({ action: 'note', detail: 'Editing Hero.jsx' })).toBe('Editing Hero.jsx')
    expect(activityDetail({ action: 'tests', detail: null })).toBeNull()
  })
})

describe('fetchCardActivity', () => {
  beforeEach(() => useBoardStore.setState({ cardActivityFeed: {} }))

  test('replaces the card list on a fresh fetch', async () => {
    await useBoardStore.getState().fetchCardActivity('c1')
    expect(useBoardStore.getState().cardActivityFeed.c1).toEqual([])
  })

  test('skips falsy and temp ids', async () => {
    await useBoardStore.getState().fetchCardActivity(null)
    await useBoardStore.getState().fetchCardActivity('temp-abc')
    expect(Object.keys(useBoardStore.getState().cardActivityFeed)).toHaveLength(0)
  })

  test('an error leaves the list alone and returns null, not 0', async () => {
    useBoardStore.setState({ cardActivityFeed: { c1: [{ id: 'x' }] } })
    supabase.from.mockReturnValueOnce(supabase._createQueryBuilder({ data: null, error: { message: 'x' } }))
    expect(await useBoardStore.getState().fetchCardActivity('c1')).toBeNull()
    expect(useBoardStore.getState().cardActivityFeed.c1).toEqual([{ id: 'x' }])
  })

  test('appends when paging with before', async () => {
    useBoardStore.setState({ cardActivityFeed: { c1: [{ id: 'x' }] } })
    await useBoardStore.getState().fetchCardActivity('c1', { before: '2026-01-01' })
    expect(useBoardStore.getState().cardActivityFeed.c1[0]).toEqual({ id: 'x' })
  })
})

describe('fetchBoardActivity', () => {
  beforeEach(() => useBoardStore.setState({ boardActivity: {} }))

  test('replaces the board list on a fresh fetch', async () => {
    await useBoardStore.getState().fetchBoardActivity('b1')
    expect(useBoardStore.getState().boardActivity.b1).toEqual([])
  })

  test('ignores the __all__ pseudo-board', async () => {
    await useBoardStore.getState().fetchBoardActivity('__all__')
    expect(useBoardStore.getState().boardActivity.__all__).toBeUndefined()
  })

  test('appends when paging with before', async () => {
    useBoardStore.setState({ boardActivity: { b1: [{ id: 'x' }] } })
    await useBoardStore.getState().fetchBoardActivity('b1', { before: '2026-01-01' })
    expect(useBoardStore.getState().boardActivity.b1[0]).toEqual({ id: 'x' })
  })
})
