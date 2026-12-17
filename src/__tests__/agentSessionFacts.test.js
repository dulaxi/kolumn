// The facts the session panel and the Agents page share (agentSessionFacts.js).
import { describe, test, expect } from 'vitest'
import { resumesText, sessionStatusText } from '../components/board/agentSessionFacts'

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
