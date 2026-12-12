import { describe, it, expect } from 'vitest'
import { plainAnswer } from '../lib/plainAnswer'

describe('plainAnswer', () => {
  it('strips bold, italic, code, links and headings', () => {
    expect(plainAnswer('Runs through 2026-12-18. **One card is due** this *week* and `x`.'))
      .toBe('Runs through 2026-12-18. One card is due this week and x.')
    expect(plainAnswer('## Plan\nSee [the board](https://x.y/z) now')).toBe('Plan See the board now')
  })
  it('drops list bullets and collapses newlines', () => {
    expect(plainAnswer('Cards:\n- **A**\n- B\n1. C\n\nDone')).toBe('Cards: A B C Done')
  })
  it('leaves plain text, snake_case and math alone', () => {
    expect(plainAnswer('Moved my_card_name to Done; 2 * 3')).toBe('Moved my_card_name to Done; 2 * 3')
    expect(plainAnswer(null)).toBe('')
  })
})
