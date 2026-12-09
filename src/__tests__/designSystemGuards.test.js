// Guards from the 2026-12-09 design-system sweep (DESIGN.md §2, §6, §7).
// Each rule was brought to zero in product code; these keep it there.
// Parked AI/chat files, marketing/landing art and Klay are out of scope,
// as in iconRules.test.js.
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

const SRC = resolve(__dirname, '..')
const SKIP = [
  /^__tests__\//,
  /^components\/chat\//,
  /^pages\/Chat(List)?Page\.jsx$/,
  /QuickAddBar\.jsx$/,
  /^components\/(marketing|landing|klay)\//,
  /^pages\/(marketing\/|LandingPage\.jsx$|BlogPostPage\.jsx$)/,
]

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (/\.jsx?$/.test(name)) out.push(p)
  }
  return out
}

const files = walk(SRC)
  .map((p) => ({ rel: relative(SRC, p), src: readFileSync(p, 'utf8') }))
  .filter(({ rel }) => !SKIP.some((re) => re.test(rel)))

function hits(re, { except = [] } = {}) {
  const out = []
  for (const { rel, src } of files) {
    if (except.includes(rel)) continue
    src.split('\n').forEach((line, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) return // comments may name the rule
      if (re.test(line)) out.push(`src/${rel}:${i + 1}`)
    })
  }
  return out
}

describe('design-system guards', () => {
  it('no transition-all — name the properties that change (§7)', () => {
    expect(hits(/\btransition-all\b/)).toEqual([])
  })
  it('no font family named inline — use var(--font-*) (§2)', () => {
    expect(hits(/(fontFamily|font-family|font-\[)\s*[:=(]?\s*['"`]?[^;}]*(JetBrains Mono|IBM Plex|SF Mono|Menlo|Consolas|Courier|Helvetica|Arial)/)).toEqual([])
  })
  it('no text under 11px outside avatar initials and marketing art (§3)', () => {
    // Avatar initials in 20–26px circles follow claude.ai (9px in a 20px
    // avatar); BoardPreview is a miniature illustration on /customers.
    const AVATARS = [
      'components/ui/Avatar.jsx',
      'components/board/CardVisual.jsx',
      'components/board/cardDetail/AssigneePicker.jsx',
      'components/board/PresenceBar.jsx',
      'components/board/BoardShareModal.jsx',
      'components/customers/BoardPreview.jsx',
    ]
    expect(hits(/text-\[(?:[0-9]|10)(?:\.\d+)?px\]/, { except: AVATARS })).toEqual([])
  })
  it('toasts only through utils/toast.js (§6)', () => {
    expect(hits(/from ['"]react-hot-toast['"]/, { except: ['utils/toast.js', 'App.jsx'] })).toEqual([])
  })
})
