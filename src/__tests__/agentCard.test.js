import { describe, test, expect } from 'vitest'
import { KIND_ICON, agentSeconds, timeChip, testsChip, receipt, isPathLabel, ringFor } from '../components/board/agentCard'

const NOW = Date.parse('2026-12-16T12:00:00Z')

describe('timeChip', () => {
  test('todo with an estimate', () => {
    expect(timeChip({ agent_estimate_min: 10 }, 'todo', false)).toEqual({ icon: 'Clock', text: '~10 min', mono: false })
  })
  test('todo without one is nothing', () => expect(timeChip({}, 'todo', false)).toBeNull())
  test('doing, not live, rounds to minutes', () => {
    expect(timeChip({ agent_work_seconds: 720, agent_doing_since: null }, 'doing', false)).toEqual({ icon: 'Timer', text: '12 min', mono: false })
    expect(timeChip({ agent_work_seconds: 5 }, 'done', false).text).toBe('1 min')
    expect(timeChip({ agent_work_seconds: 61 }, 'done', false).text).toBe('2 min')
  })
  test('doing live ticks mm:ss', () => {
    const card = { agent_work_seconds: 0, agent_doing_since: new Date(NOW - 724000).toISOString() }
    expect(timeChip(card, 'doing', true, NOW)).toEqual({ icon: 'Timer', text: '12:04', mono: true })
    expect(timeChip({ agent_work_seconds: 4325 }, 'doing', true, NOW).text).toBe('72:05')
  })
  test('done with no time is nothing', () => expect(timeChip({}, 'done', false)).toBeNull())
})

describe('agentSeconds', () => {
  test('banked plus open stretch', () => {
    expect(agentSeconds({ agent_work_seconds: 60, agent_doing_since: new Date(NOW - 30500).toISOString() }, NOW)).toBe(90)
    expect(agentSeconds({}, NOW)).toBe(0)
  })
})

describe('testsChip', () => {
  test('failing, passing, none, null', () => {
    expect(testsChip({ agent_tests: { passed: 10, failed: 2, failing: [] } }, 'doing')).toEqual({ tone: 'fail', text: '2 failing' })
    expect(testsChip({ agent_tests: { passed: 12, failed: 0, failing: [] } }, 'doing')).toEqual({ tone: 'pass', text: '12/12' })
    expect(testsChip({ agent_files: [{ path: 'a', added: 1, removed: 0 }] }, 'done')).toEqual({ tone: 'none', text: 'No tests' })
    expect(testsChip({ agent_files: [] }, 'done')).toBeNull()
    expect(testsChip({ agent_files: [{ path: 'a' }] }, 'doing')).toBeNull()
  })
})

describe('receipt', () => {
  test('sums files and carries pr', () => {
    expect(receipt({
      agent_files: [{ path: 'a', added: 120, removed: 34 }, { path: 'b', added: 0, removed: 0 }, { path: 'c', added: 0, removed: 0 }],
      agent_links: { pr: { number: 42 } },
    })).toEqual({ files: 3, added: 120, removed: 34, pr: 42 })
    expect(receipt({})).toBeNull()
  })
  test('commit sha', () => {
    expect(receipt({ agent_links: { commit: { sha: 'abc' } } })).toEqual({ files: 0, added: 0, removed: 0, commit: 'abc' })
  })
})

test('isPathLabel, ringFor, KIND_ICON', () => {
  expect(isPathLabel('src/a')).toBe(true)
  expect(isPathLabel('a.js')).toBe(true)
  expect(isPathLabel('bug')).toBe(false)
  expect(ringFor({ agent_failed: 'x', agent_needs_you: 'q' })).toBe('failed')
  expect(ringFor({ agent_needs_you: 'q' })).toBe('needs-you')
  expect(ringFor({})).toBeNull()
  expect(KIND_ICON.deploy).toBe('RocketLaunch')
})
