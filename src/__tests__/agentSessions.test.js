import { describe, test, expect } from 'vitest'
import {
  sessionBoards, visibleSessions, sessionState, groupSessions, needsYouTotal, failedTotal, lastAlive, sessionHref, TOOL_LABEL,
} from '../store/agentSessions'

const NOW = Date.parse('2026-12-15T12:00:00Z')
const ago = (min) => new Date(NOW - min * 60000).toISOString()
const s = (id, extra = {}) => ({
  id, status: 'working', updated_at: ago(1), needs_you_count: 0, waiting_for: null, project_id: null, ...extra,
})
const b = (id, sessionId, extra = {}) => ({ id, agent_session_id: sessionId, archived_at: null, created_at: ago(100), ...extra })

describe('sessionBoards / visibleSessions', () => {
  test('boards of a session, from a map or a list, archived ones left out', () => {
    const boards = { b1: b('b1', 's1'), b2: b('b2', 's1', { archived_at: 'x' }), b3: b('b3', 's2') }
    expect(sessionBoards(s('s1'), boards).map((x) => x.id)).toEqual(['b1'])
    expect(sessionBoards(s('s1'), Object.values(boards)).map((x) => x.id)).toEqual(['b1'])
  })

  test('a session with no active board is hidden', () => {
    const boards = { b1: b('b1', 's1', { archived_at: 'x' }), b3: b('b3', 's2') }
    expect(visibleSessions([s('s1'), s('s2'), s('s3')], boards).map((x) => x.id)).toEqual(['s2'])
  })

  test('takes sessions as a map too', () => {
    expect(visibleSessions({ s2: s('s2') }, { b3: b('b3', 's2') }).map((x) => x.id)).toEqual(['s2'])
  })
})

describe('sessionState', () => {
  test('waiting wins over working', () => {
    expect(sessionState(s('a', { waiting_for: 'a yes' }), NOW)).toBe('waiting')
    expect(sessionState(s('a', { needs_you_count: 1 }), NOW)).toBe('waiting')
  })
  test('working, quiet at exactly 10 minutes', () => {
    expect(sessionState(s('a', { updated_at: ago(9.9) }), NOW)).toBe('working')
    expect(sessionState(s('a', { updated_at: ago(10) }), NOW)).toBe('quiet')
  })
  test('done and stopped', () => {
    expect(sessionState(s('a', { status: 'done' }), NOW)).toBe('done')
    expect(sessionState(s('a', { status: 'stopped', needs_you_count: 3 }), NOW)).toBe('stopped')
  })
  test('needs-you wins over done', () => {
    expect(sessionState(s('a', { status: 'done', needs_you_count: 1 }), NOW)).toBe('waiting')
    expect(sessionState(s('a', { status: 'done', waiting_for: 'x' }), NOW)).toBe('waiting')
    expect(groupSessions([s('a', { status: 'done', needs_you_count: 1 })], NOW)[0].key).toBe('waiting')
  })
})

describe('groupSessions', () => {
  test('groups, labels, newest first, no empty groups', () => {
    const list = [
      s('old', { updated_at: ago(30) }),
      s('new', { updated_at: ago(2) }),
      s('wait', { waiting_for: 'x' }),
      s('fin', { status: 'done' }),
    ]
    const groups = groupSessions(list, NOW)
    expect(groups.map((g) => [g.key, g.label])).toEqual([
      ['waiting', 'Needs you'], ['active', 'Working'], ['finished', 'Finished'],
    ])
    expect(groups[1].items.map((x) => x.id)).toEqual(['new', 'old'])
    expect(groupSessions([s('a', { status: 'done' })], NOW).map((g) => g.key)).toEqual(['finished'])
    expect(groupSessions([], NOW)).toEqual([])
  })
})

describe('needsYouTotal', () => {
  test('sums counts and the waiting_for lines', () => {
    expect(needsYouTotal([s('a', { needs_you_count: 2, waiting_for: 'x' }), s('b', { needs_you_count: 1 }), s('c')])).toBe(4)
  })
  test('skips stopped sessions', () => {
    expect(needsYouTotal([s('a', { status: 'stopped', needs_you_count: 2, waiting_for: 'x' }), s('b', { status: 'done', needs_you_count: 1 })])).toBe(1)
  })
})

describe('sessionHref', () => {
  test('several boards and a project go to the project', () => {
    const boards = { b1: b('b1', 's1'), b2: b('b2', 's1') }
    expect(sessionHref(s('s1', { project_id: 'p1' }), boards)).toBe('/projects/p1')
  })
  test('otherwise the first board', () => {
    const boards = { b2: b('b2', 's1', { created_at: ago(5) }), b1: b('b1', 's1', { created_at: ago(50) }) }
    expect(sessionHref(s('s1', { project_id: 'p1' }), { b1: boards.b1 })).toBe('/boards?board=b1')
    expect(sessionHref(s('s1'), boards)).toBe('/boards?board=b1')
  })
})

test('TOOL_LABEL', () => {
  expect(TOOL_LABEL).toEqual({ 'claude-code': 'Claude Code', codex: 'Codex', chatgpt: 'ChatGPT', other: 'Agent' })
})

describe('paused and error', () => {
  const hrs = (h) => new Date(NOW + h * 3600000).toISOString()
  test('paused until resumes_at', () => {
    expect(sessionState(s('a', { status: 'paused', resumes_at: hrs(1), updated_at: hrs(-2) }), NOW)).toBe('paused')
  })
  test('past its window it reads quiet, measured from resumes_at', () => {
    expect(sessionState(s('a', { status: 'paused', resumes_at: ago(11), updated_at: ago(300) }), NOW)).toBe('quiet')
    expect(sessionState(s('a', { status: 'paused', resumes_at: ago(5), updated_at: ago(300) }), NOW)).toBe('working')
  })
  test('no resumes_at: paused for 24 h after the last write', () => {
    expect(sessionState(s('a', { status: 'paused', updated_at: ago(25 * 60) }), NOW)).toBe('quiet')
    expect(sessionState(s('a', { status: 'paused', updated_at: ago(23 * 60) }), NOW)).toBe('paused')
  })
  test('an unreadable resumes_at counts as none', () => {
    expect(sessionState(s('a', { status: 'paused', resumes_at: 'soon', updated_at: ago(23 * 60) }), NOW)).toBe('paused')
    expect(sessionState(s('a', { status: 'paused', resumes_at: 'soon', updated_at: ago(25 * 60) }), NOW)).toBe('quiet')
  })
  test('error, and stopped still first', () => {
    expect(sessionState({ status: 'error' }, NOW)).toBe('error')
    expect(sessionState(s('a', { status: 'stopped', resumes_at: hrs(1) }), NOW)).toBe('stopped')
  })
  test('paused and error group under waiting', () => {
    const groups = groupSessions([s('p', { status: 'paused', resumes_at: hrs(1) }), s('e', { status: 'error' })], NOW)
    expect(groups).toHaveLength(1)
    expect(groups[0].key).toBe('waiting')
    expect(groups[0].items).toHaveLength(2)
  })
  test('failedTotal and lastAlive', () => {
    expect(failedTotal([s('a', { failed_count: 2 }), s('b', { failed_count: 1, status: 'stopped' }), s('c')])).toBe(2)
    expect(lastAlive(s('a', { updated_at: ago(60), resumes_at: ago(10) }))).toBe(NOW - 10 * 60000)
    expect(lastAlive(s('a', { updated_at: ago(60) }))).toBe(NOW - 60 * 60000)
  })
})
