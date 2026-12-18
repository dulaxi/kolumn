// A person's old profile icon is retired (spec 2026-12-17 "Self vs
// teammate"): you see your picture, everyone else sees initials. Nothing in
// the app reads a profile's icon, and the person-drawing files don't render
// one through DynamicIcon.
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

const SRC = resolve(__dirname, '..')

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) {
      if (relative(SRC, p) !== '__tests__') walk(p, out)
    } else if (/\.(jsx?|tsx?)$/.test(name)) out.push(p)
  }
  return out
}

const files = walk(SRC).map((p) => ({ rel: relative(SRC, p), src: readFileSync(p, 'utf8') }))
const read = (rel) => files.find((f) => f.rel === rel).src

describe('no profile icon', () => {
  it('nothing reads profile.icon / profiles.icon', () => {
    const hits = files.filter((f) => /\bprofiles?\??\.icon\b/.test(f.src)).map((f) => f.rel)
    expect(hits).toEqual([])
  })

  it('no presence or move record carries an icon (moverIcon, moved_by_icon)', () => {
    const hits = files.filter((f) => /\bmoverIcon\b|\bmoved_by_icon\b/.test(f.src)).map((f) => f.rel)
    expect(hits).toEqual([])
  })

  it.each([
    'components/board/BoardShareModal.jsx',
    'components/workspace/WorkspaceMembers.jsx',
    'components/layout/UserMenu.jsx',
    'components/board/cardDetail/AssigneePicker.jsx',
  ])('%s does not import DynamicIcon', (rel) => {
    expect(read(rel)).not.toMatch(/import\s+DynamicIcon\b/)
  })

  // CardVisual keeps DynamicIcon for the card's own icon, and only for it.
  it('CardVisual uses DynamicIcon only for the card icon', () => {
    const names = [...read('components/board/CardVisual.jsx').matchAll(/<DynamicIcon\s+name=\{([^}]+)\}/g)].map((m) => m[1])
    expect(names.length).toBeGreaterThan(0)
    expect(new Set(names)).toEqual(new Set(['displayIcon']))
  })
})
