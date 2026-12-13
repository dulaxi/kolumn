import { describe, test, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve, relative } from 'node:path'

// Audit A25: a transition that moves or resizes something must stop under
// reduced motion (OS setting or Settings → Accessibility). Every
// `transition-[…]` naming a layout or position property in app code must
// carry a class the reduced-motion guard in index.css switches off.
const SRC = resolve(__dirname, '..')
const SKIP = ['__tests__', 'klay', 'sandbox', 'marketing']
const GUARDED = /\b(slide-motion|drawer-motion|switch-thumb)\b/
const MOVING = /transition-\[[^\]]*\b(width|height|margin|translate|left|right|top|bottom|inset)\b[^\]]*\]/

const files = (dir) => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name)
  if (SKIP.includes(name)) return []
  if (statSync(path).isDirectory()) return files(path)
  return /\.(jsx?|tsx?)$/.test(name) ? [path] : []
})

describe('reduced motion covers moving transitions', () => {
  test('every moving transition-[…] carries a guarded class', () => {
    const offenders = []
    for (const file of files(SRC)) {
      readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
        if (MOVING.test(line) && !GUARDED.test(line)) offenders.push(`${relative(SRC, file)}:${i + 1}`)
      })
    }
    expect(offenders).toEqual([])
  })

  test('the guard switches slide-motion transitions off and stops spinners, in both triggers', () => {
    const css = readFileSync(join(SRC, 'index.css'), 'utf8')
    expect(css).toContain(':root:not([data-motion="full"]) :is(.drawer-motion, .switch-thumb, .slide-motion) { transition: none !important; }')
    expect(css).toContain(':root[data-motion="reduced"] :is(.drawer-motion, .switch-thumb, .slide-motion) { transition: none !important; }')
    expect(css.match(/\.animate-shake, \.animate-spin,/g)).toHaveLength(2)
  })
})
