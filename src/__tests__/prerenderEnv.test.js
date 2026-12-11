// @vitest-environment node
import { describe, test, expect, vi, afterEach } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

// The marketing prerender runs in Node at build time, where src/lib/env.js
// throws without the Supabase vars. prerender-entry sets __KOLUMN_EMBED__
// to defuse it, but only as a statement in its body — its static imports
// evaluate first. So nothing in the entry's STATIC import graph may reach
// env.js. (Dynamic import()s, like renderHome's auth store, run after the
// flag is set.) It once did: ErrorBoundary → observability → env.

const SRC = join(process.cwd(), 'src')
const ENTRY = join(SRC, 'prerender-entry.jsx')
const ENV = join(SRC, 'lib', 'env.js')

function resolveLocal(from, spec) {
  if (!spec.startsWith('.')) return null
  const base = resolve(dirname(from), spec)
  for (const c of [base, `${base}.js`, `${base}.jsx`, join(base, 'index.js'), join(base, 'index.jsx')]) {
    if (existsSync(c) && /\.(js|jsx)$/.test(c)) return c
  }
  return null
}

// Static `import … from '…'`, `import '…'` and `export … from '…'` only.
const STATIC_IMPORT = /^\s*(?:import|export)\s+(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]/gm

function staticGraph(entry) {
  const seen = new Map([[entry, null]])
  const queue = [entry]
  while (queue.length) {
    const file = queue.shift()
    const code = readFileSync(file, 'utf8')
    for (const [, spec] of code.matchAll(STATIC_IMPORT)) {
      const dep = resolveLocal(file, spec)
      if (dep && !seen.has(dep)) {
        seen.set(dep, file)
        queue.push(dep)
      }
    }
  }
  return seen
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
  delete globalThis.__KOLUMN_EMBED__
})

describe('the prerender entry never reaches lib/env.js', () => {
  test("env.js is not in the entry's static import graph", () => {
    const graph = staticGraph(ENTRY)
    expect(graph.size).toBeGreaterThan(5) // the walker found the graph
    expect(graph.has(join(SRC, 'components', 'ErrorBoundary.jsx'))).toBe(true)
    const chain = []
    for (let f = ENV; graph.has(f) && f; f = graph.get(f)) chain.unshift(f.slice(SRC.length + 1))
    expect(chain, `reached via ${chain.join(' → ')}`).toEqual([])
  })

  test('the entry loads and renders a page with the Supabase vars unset', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '')
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '')
    delete globalThis.__KOLUMN_EMBED__
    // Proves the stub bites: env.js itself throws when imported like this.
    await expect(import('../lib/env')).rejects.toThrow(/VITE_SUPABASE_URL/)
    vi.resetModules()
    const { renderRoute } = await import('../prerender-entry')
    const html = await renderRoute('/pricing')
    expect(html).toMatch(/<h1[^>]*>Pricing<\/h1>/)
  })
})
