// Components in src/components/ui/ render on prerendered marketing pages,
// whose Node build cannot load src/lib/env.js (it throws without Supabase
// env vars) or the Supabase client built on it. Two rules:
//   1. no ui/ file imports a store or lib/env itself — a primitive takes
//      what it needs as props;
//   2. nothing a ui/ file reaches, however indirectly, is lib/env or
//      lib/supabase. (A transitive hop into settingsStore is fine: it is
//      local-only — zustand persist + theme/motion utils, no Supabase.
//      EmptyState / NotFoundState reach it through PixelKlay's
//      useReducedMotion.)
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

const SRC = resolve(__dirname, '..')
const UI = join(SRC, 'components/ui')
const DIRECT = [/^store\//, /^lib\/env$/]
const TRANSITIVE = [/^lib\/env$/, /^lib\/supabase$/]

const IMPORT = /(?:^|\n)\s*(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|(?:^|\n)\s*import\s*['"]([^'"]+)['"]/g

function resolveLocal(from, spec) {
  if (!spec.startsWith('.')) return null
  const base = resolve(dirname(from), spec)
  for (const p of [base, `${base}.js`, `${base}.jsx`, join(base, 'index.js'), join(base, 'index.jsx')]) {
    if (existsSync(p) && /\.jsx?$/.test(p)) return p
  }
  return base
}

// Every local file reachable from `start`, with the chain that reached it.
function reachable(start) {
  const seen = new Map([[start, [relative(SRC, start)]]])
  const queue = [start]
  while (queue.length) {
    const file = queue.shift()
    if (!existsSync(file) || !/\.jsx?$/.test(file)) continue
    const src = readFileSync(file, 'utf8')
    for (const m of src.matchAll(IMPORT)) {
      const target = resolveLocal(file, m[1] || m[2] || m[3])
      if (!target || seen.has(target)) continue
      seen.set(target, [...seen.get(file), relative(SRC, target)])
      queue.push(target)
    }
  }
  return seen
}

const rel = (p) => relative(SRC, p).replace(/\.jsx?$/, '')

export function directImports(file) {
  const out = []
  for (const m of readFileSync(file, 'utf8').matchAll(IMPORT)) {
    const target = resolveLocal(file, m[1] || m[2] || m[3])
    if (target && DIRECT.some((re) => re.test(rel(target)))) out.push(rel(target))
  }
  return out
}

export function forbiddenReach(file) {
  const out = []
  for (const [target, chain] of reachable(file)) {
    if (TRANSITIVE.some((re) => re.test(rel(target)))) out.push(chain.join(' → '))
  }
  return out
}

describe('ui/ import graph', () => {
  const files = readdirSync(UI).filter((n) => /\.jsx?$/.test(n))

  it('finds the primitives', () => {
    expect(files).toEqual(expect.arrayContaining(['Button.jsx', 'Checkbox.jsx', 'Select.jsx', 'Stack.jsx']))
  })

  it.each(files)('components/ui/%s imports no store or lib/env', (name) => {
    expect(directImports(join(UI, name))).toEqual([])
  })

  it.each(files)('components/ui/%s never reaches lib/env or lib/supabase', (name) => {
    expect(forbiddenReach(join(UI, name))).toEqual([])
  })

  it('catches both (fixture: the sidebar imports stores and reaches lib/env)', () => {
    const sidebar = join(SRC, 'components/layout/Sidebar.jsx')
    expect(directImports(sidebar).some((t) => t.startsWith('store/'))).toBe(true)
    expect(forbiddenReach(sidebar).some((c) => c.endsWith('lib/env.js'))).toBe(true)
  })
})
