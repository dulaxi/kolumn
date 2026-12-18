import { describe, test, expect } from 'vitest'
import { timelineLine } from '../components/board/agentTimelineLines'

describe('timelineLine', () => {
  test('started names the planned step count', () => {
    expect(timelineLine({ action: 'started', meta: { steps: 3 } })).toMatchObject({ icon: 'Play', text: 'Started · planned 3 steps' })
    expect(timelineLine({ action: 'started', meta: { steps: 1 } }).text).toBe('Started · planned 1 step')
    expect(timelineLine({ action: 'started', meta: { steps: 0 } }).text).toBe('Started')
  })

  test('note is the now-doing line itself', () => {
    expect(timelineLine({ action: 'note', detail: 'Fixing the yearly toggle', meta: { text: 'Fixing the yearly toggle' } }))
      .toEqual({ icon: 'ArrowRight', text: 'Fixing the yearly toggle' })
  })

  test('files shows the first new file name as code, then how many more', () => {
    const line = timelineLine({
      action: 'files',
      meta: { new_paths: ['src/pricing/Toggle.jsx', 'src/pricing/plans.ts', 'src/pricing/Table.test.jsx'], added: 90, removed: 28 },
    })
    expect(line.code).toBe('Toggle.jsx')
    expect(line.text).toBe('Edited Toggle.jsx and 2 more')
    expect(line.text.endsWith('and 2 more')).toBe(true)
    expect(timelineLine({ action: 'files', meta: { new_paths: ['Table.jsx'] } })).toEqual({ icon: 'PencilSimple', text: 'Edited Table.jsx', code: 'Table.jsx' })
  })

  test('a failing run names the failing tests, in danger', () => {
    expect(timelineLine({ action: 'tests', meta: { passed: 10, failed: 2, failing: ['yearly toggle', 'price format'] } }))
      .toMatchObject({ text: 'Running tests — 2 failing (yearly toggle, price format)', tone: 'danger' })
    expect(timelineLine({ action: 'tests', meta: { passed: 10, failed: 2, failing: [] } }).text).toBe('Running tests — 2 failing')
  })

  test('a passing run reads passed over total, no tone', () => {
    const line = timelineLine({ action: 'tests', meta: { passed: 12, failed: 0, failing: [] } })
    expect(line.text).toBe('Tests passed · 12/12')
    expect(line.tone).toBeUndefined()
  })

  test('asked quotes the question, a review asks you to check, both warning', () => {
    expect(timelineLine({ action: 'asked', detail: 'Show prices with or without VAT?', meta: { text: 'Show prices with or without VAT?', kind: 'question' } }))
      .toEqual({ icon: 'Hand', text: 'Asked “Show prices with or without VAT?”', tone: 'warning' })
    expect(timelineLine({ action: 'asked', meta: { text: 'The new table', kind: 'review' } }))
      .toEqual({ icon: 'Eye', text: 'Asked you to check “The new table”', tone: 'warning' })
  })

  test('dismissed says You for the signed-in user, the name for anyone else', () => {
    const row = (kind) => ({ action: 'dismissed', user_id: 'u1', actor_name: 'Alice', meta: { kind } })
    const me = { currentUserId: 'u1' }
    expect(timelineLine(row('question'), me).text).toBe('You dismissed the question')
    expect(timelineLine(row('review'), me).text).toBe('You dismissed the check')
    expect(timelineLine(row('failed'), me).text).toBe('You dismissed the failure')
    expect(timelineLine(row('question'), { currentUserId: 'u2' }).text).toBe('Alice dismissed the question')
    expect(timelineLine(row('review')).text).toBe('Alice dismissed the check')
  })

  test('failed reads Stopped with the reason, in danger', () => {
    expect(timelineLine({ action: 'failed', detail: 'Out of disk', meta: { reason: 'Out of disk' } }))
      .toMatchObject({ text: 'Stopped: Out of disk', tone: 'danger' })
  })

  test('moved names the column; an agent row reads "Moved to", a drag names who moved it', () => {
    // The agent's own move: the target title only.
    expect(timelineLine({ action: 'moved', detail: 'Done', user_id: 'u1', actor_name: 'Claude Code', meta: {} }, { currentUserId: 'u1' }).text)
      .toBe('Moved to Done')
    // Your drag ("From → To", written by the app).
    expect(timelineLine({ action: 'moved', detail: 'In progress → Done', user_id: 'u1', actor_name: 'Alice', meta: {} }, { currentUserId: 'u1' }).text)
      .toBe('You moved to Done')
    // A teammate's drag.
    expect(timelineLine({ action: 'moved', detail: 'In progress → Done', user_id: 'u2', actor_name: 'Bob', meta: {} }, { currentUserId: 'u1' }).text)
      .toBe('Bob moved to Done')
    expect(timelineLine({ action: 'moved', detail: 'In progress → Done', meta: {} }).text).toBe('Someone moved to Done')
  })

  test('outcome reads Done with the outcome', () => {
    expect(timelineLine({ action: 'outcome', detail: 'Table ships both plans', meta: { text: 'Table ships both plans' } }).text)
      .toBe('Done · Table ships both plans')
  })

  test('cardTitle is appended, and named as the line\'s card', () => {
    const line = timelineLine({ action: 'started', meta: { steps: 2 } }, { cardTitle: 'Pricing table' })
    expect(line.text).toBe('Started · planned 2 steps · Pricing table')
    expect(line.card).toBe('Pricing table')
  })

  test('a move uses the activity dialog\'s glyph', () => {
    expect(timelineLine({ action: 'moved', detail: 'Done', meta: {} }).icon).toBe('ArrowsLeftRight')
  })

  test('with a cardTitle (the session panel) an outcome is short: Done · the card', () => {
    const line = timelineLine({ action: 'outcome', meta: { text: 'Added 12 tests; all pass.' } }, { cardTitle: 'Add pricing tests' })
    expect(line.text).toBe('Done · Add pricing tests')
    expect(line.tone).toBe('success')
  })

  test('unknown and non-agent actions are skipped', () => {
    expect(timelineLine({ action: 'xyz' })).toBeNull()
    expect(timelineLine({ action: 'checklist_added', detail: 'Step' })).toBeNull()
    expect(timelineLine(null)).toBeNull()
  })
})
