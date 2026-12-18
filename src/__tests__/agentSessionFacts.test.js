// The facts the session panel and the Agents page share (agentSessionFacts.js).
import { describe, test, expect } from 'vitest'
import { needsYouAt, resumesText, sessionMinutes, sessionStatusText } from '../components/board/agentSessionFacts'

// Local wall-clock times, so formatted clocks don't depend on the TZ.
const at = (h, m) => new Date(2026, 11, 16, h, m).toISOString()
const NOW = new Date(2026, 11, 16, 12, 32).getTime()

describe('resume time', () => {
  test('am/pm is lowercase', () => {
    const paused = { status: 'paused', resumes_at: at(15, 40), updated_at: at(12, 32) }
    expect(resumesText(paused, NOW)).toBe('3:40 pm')
    expect(sessionStatusText(paused, NOW)).toBe('Paused · resumes 3:40 pm')
  })

  test('an unreadable resume time is null', () => {
    expect(resumesText({ status: 'paused', resumes_at: 'soon', updated_at: at(12, 32) }, NOW)).toBeNull()
    expect(resumesText({ status: 'paused', resumes_at: null, updated_at: at(12, 32) }, NOW)).toBeNull()
  })
})

describe('sessionMinutes: time since the session started', () => {
  const base = { started_at: at(11, 58), created_at: at(11, 50), updated_at: at(12, 31) }

  test('a working session counts to now', () => {
    expect(sessionMinutes({ ...base, status: 'working' }, NOW)).toBe(34)
  })

  test('a quiet session counts to now as well', () => {
    expect(sessionMinutes({ ...base, status: 'working', updated_at: at(12, 0) }, NOW)).toBe(34)
  })

  test('paused, error or waiting stops at its last write; never at resumes_at', () => {
    expect(sessionMinutes({ ...base, status: 'paused', resumes_at: at(15, 40) }, NOW)).toBe(33)
    expect(sessionMinutes({ ...base, status: 'error' }, NOW)).toBe(33)
    expect(sessionMinutes({ ...base, status: 'working', waiting_for: 'Which API?' }, NOW)).toBe(33)
  })

  test('an ended session stops at ended_at', () => {
    expect(sessionMinutes({ ...base, status: 'done', ended_at: at(12, 10) }, NOW)).toBe(12)
  })

  test('falls back to created_at; rounds up, at least 1 once started', () => {
    expect(sessionMinutes({ created_at: at(11, 50), updated_at: at(12, 31), status: 'working' }, NOW)).toBe(42)
    expect(sessionMinutes({ started_at: new Date(NOW - 20000).toISOString(), updated_at: at(12, 32), status: 'working' }, NOW)).toBe(1)
    expect(sessionMinutes({ started_at: new Date(NOW - 61000).toISOString(), updated_at: at(12, 32), status: 'working' }, NOW)).toBe(2)
  })

  test('0 for an unreadable start', () => {
    expect(sessionMinutes({ started_at: 'yesterday', updated_at: at(12, 31), status: 'working' }, NOW)).toBe(0)
    expect(sessionMinutes({ updated_at: at(12, 31), status: 'working' }, NOW)).toBe(0)
  })
})

describe('needsYouAt: when a card asked or failed', () => {
  const rows = [
    { id: 'a1', card_id: 'c1', action: 'asked', created_at: at(12, 5) },
    { id: 'a2', card_id: 'c1', action: 'asked', created_at: at(12, 25) },
    { id: 'a3', card_id: 'c1', action: 'files', created_at: at(12, 30) },
    { id: 'a4', card_id: 'c2', action: 'asked', created_at: at(12, 28) },
    { id: 'a5', card_id: 'c1', action: 'failed', created_at: at(12, 20) },
  ]

  test('the newest asked row for the card, as HH:mm', () => {
    expect(needsYouAt({ id: 'c1', agent_needs_you: 'Use Stripe?' }, rows, NOW)).toBe('12:25')
  })

  test('a failed card goes by its newest failed row', () => {
    expect(needsYouAt({ id: 'c1', agent_failed: 'Broke', agent_needs_you: 'Use Stripe?' }, rows, NOW)).toBe('12:20')
  })

  test('null when no such row is loaded, or its time is unreadable', () => {
    expect(needsYouAt({ id: 'c3', agent_needs_you: 'x' }, rows, NOW)).toBeNull()
    expect(needsYouAt({ id: 'c2', agent_failed: 'x' }, rows, NOW)).toBeNull()
    expect(needsYouAt({ id: 'c9', agent_needs_you: 'x' }, [{ id: 'z', card_id: 'c9', action: 'asked', created_at: 'soon' }], NOW)).toBeNull()
    expect(needsYouAt({ id: 'c1', agent_needs_you: 'x' }, undefined, NOW)).toBeNull()
  })
})
