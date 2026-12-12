// cn() (utils/cn.js) teaches tailwind-merge each custom @theme step. A step
// it does not know is read as something else — an unknown `text-*` role is
// taken for a text colour, so `cn('text-<newrole>', 'text-[var(--text-primary)]')`
// silently drops the role — and every primitive's className merge breaks
// with no other failing test. This pins cn's lists to index.css's @theme
// blocks (every one, `@theme static` included), in both directions.
import { describe, test, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cn, TEXT_ROLES, RADII, SPACING, SHADOWS, EASES, BREAKPOINTS, TRACKING } from '../utils/cn'

const css = readFileSync(resolve(__dirname, '../index.css'), 'utf8')

// Every `@theme { … }` / `@theme static { … }` body, comments stripped.
function themeBodies(source) {
  const bodies = []
  const open = /@theme\b[^{;]*\{/g
  let m
  while ((m = open.exec(source))) {
    let i = m.index + m[0].length
    const start = i
    for (let depth = 1; depth; i++) {
      if (source[i] === '{') depth++
      else if (source[i] === '}') depth--
    }
    bodies.push(source.slice(start, i - 1).replace(/\/\*[\s\S]*?\*\//g, ''))
  }
  return bodies
}

const bodies = themeBodies(css)
const declared = bodies.flatMap((body) => [...body.matchAll(/(--[\w-]+(?:-\*)?)\s*:/g)].map((d) => d[1]))

// The step names of one namespace: `--text-body` → `body`. Skips the reset
// (`--text-*: initial`), sub-properties (`--text-body--line-height`) and the
// bare namespace (`--spacing`, the base unit).
function steps(ns) {
  const prefix = `--${ns}-`
  return [...new Set(
    declared
      .filter((n) => n.startsWith(prefix))
      .map((n) => n.slice(prefix.length))
      .filter((s) => s && !s.includes('*') && !s.includes('--')),
  )].sort()
}

const sorted = (list) => [...list].sort()

describe('cn() lists match @theme', () => {
  test('index.css has both the main and the static @theme blocks', () => {
    expect(bodies.length).toBeGreaterThanOrEqual(2)
    expect(css).toMatch(/@theme static\s*\{/)
  })

  test.each([
    ['text', TEXT_ROLES],
    ['radius', RADII],
    ['spacing', SPACING],
    ['shadow', SHADOWS],
    ['ease', EASES],
    ['breakpoint', BREAKPOINTS],
    ['tracking', TRACKING],
  ])('--%s-* steps equal cn\'s list', (ns, list) => {
    const theme = steps(ns)
    expect(theme.length).toBeGreaterThan(0)
    // Set equality, both directions: a token added to @theme without cn, or
    // left in cn after @theme drops it, fails here.
    expect(sorted(list)).toEqual(theme)
  })

  // Documentation of the failure this test prevents. A known role survives
  // next to an arbitrary colour; a role cn has never heard of does not —
  // which is what would happen to a new --text-* role missing from TEXT_ROLES.
  test('why: an unlisted text role is read as a colour and dropped', () => {
    expect(cn('text-body', 'text-[var(--text-primary)]')).toBe('text-body text-[var(--text-primary)]')
    expect(cn('text-notarole', 'text-[var(--text-primary)]')).toBe('text-[var(--text-primary)]')
  })

  // Families cn needs no list for: tailwind-merge accepts any name for font
  // families and colours, and --dur-* is not a Tailwind namespace (it is
  // only reached through `duration-(--dur-*)`).
  test('font families need no list', () => {
    expect(cn('font-mono', 'font-logo')).toBe('font-logo')
    expect(cn('font-logo', 'font-bold')).toBe('font-logo font-bold')
  })
})
