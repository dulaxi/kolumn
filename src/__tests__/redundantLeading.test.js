// A type role carries its own line height (index.css @theme). A leading-N
// beside it that equals that height does nothing; design-debt Task 3
// (2026-12-10) removed the 24 there were. This keeps them from coming back.
// Only unprefixed pairs in one string literal are checked (a responsive
// role such as sm:text-page-title makes the leading a real override).
import { describe, test, expect } from 'vitest'
import { sourceFiles } from './designSystemScan'

const ROLE_LINE_PX = { micro: 16, caption: 16, footnote: 18, body: 20, prose: 22, reading: 24, heading: 28, 'page-title': 32, hero: 40 }
const STRING = /'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g
const ROLE = /(?<![\w:-])text-(micro|caption|footnote|body|prose|reading|heading|page-title|hero)(?![\w-])/g
const LEADING = /(?<![\w:-])leading-(\d+)(?![\w.-])/g

describe('no leading-N restates its role', () => {
  test('every role + leading-N pair in a class string is a real override', () => {
    const found = []
    for (const { rel, src } of sourceFiles()) {
      for (const [str] of src.matchAll(STRING)) {
        const roles = [...str.matchAll(ROLE)].map((m) => m[1])
        if (roles.length !== 1 || /(?<![\w-])[\w-]+:text-/.test(str)) continue
        for (const m of str.matchAll(LEADING)) {
          if (Number(m[1]) * 4 === ROLE_LINE_PX[roles[0]]) found.push(`${rel}: text-${roles[0]} ${m[0]}`)
        }
      }
    }
    expect(found).toEqual([])
  })
})
