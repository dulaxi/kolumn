import { describe, test, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

// A sent message looks the same in the real chat and in every marketing mock
// of it (2026-12-09): all of them read USER_BUBBLE from constants/chatStyles.
const SRC = path.resolve(__dirname, '..')
const read = (rel) => fs.readFileSync(path.join(SRC, rel), 'utf8')

describe('chat bubble is one shared style', () => {
  test.each([
    'components/chat/ChatMessage.jsx',
    'pages/marketing/SolutionPage.jsx',
    'pages/marketing/FeaturePage.jsx',
  ])('%s uses USER_BUBBLE', (rel) => {
    expect(read(rel)).toMatch(/USER_BUBBLE/)
  })

  test('nobody hand-rolls the bubble tail outside chatStyles', () => {
    const hits = []
    const walk = (dir) => {
      for (const f of fs.readdirSync(dir)) {
        const p = path.join(dir, f)
        if (fs.statSync(p).isDirectory()) { if (f !== '__tests__') walk(p); continue }
        if (!/\.(jsx?|tsx?)$/.test(f) || p.endsWith('chatStyles.js')) continue
        if (/rounded-br-\[4px\]|rounded-bl-sm|rounded-br-sm/.test(fs.readFileSync(p, 'utf8'))) hits.push(path.relative(SRC, p))
      }
    }
    walk(SRC)
    expect(hits).toEqual([])
  })
})
