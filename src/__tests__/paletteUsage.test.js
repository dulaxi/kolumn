import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

const SRC = resolve(__dirname, '..')

// Parked AI/chat surfaces are excluded from palette sweeps.
const PARKED = [
  /^components\/chat\//,
  /^pages\/ChatPage\.jsx$/,
  /^pages\/ChatListPage\.jsx$/,
  /QuickAddBar\.jsx$/,
  /^lib\/(aiClient|pillAgentLoop|toolExecutor)\.js$/,
]

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) {
      if (name === '__tests__') continue
      walk(p, out)
    } else if (/\.(js|jsx)$/.test(name)) out.push(p)
  }
  return out
}

const files = walk(SRC)
  .map((p) => ({ p, rel: relative(SRC, p) }))
  .filter(({ rel }) => !PARKED.some((re) => re.test(rel)))

function hits(re, skip = () => false) {
  const out = []
  for (const { p, rel } of files) {
    if (skip(rel)) continue
    readFileSync(p, 'utf8')
      .split('\n')
      .forEach((line, i) => {
        if (re.test(line)) out.push(`src/${rel}:${i + 1}`)
      })
  }
  return out
}

describe('palette usage', () => {
  it('text tokens are not used as shape fills (use --ink / --ink-soft)', () => {
    expect(
      hits(/(?:bg|border|fill|stroke|ring|outline|divide)-\[var\(--text-(primary|secondary|muted|faint)\)\]/),
    ).toEqual([])
  })
  it('sand/mist are not used as fills (use --surface-raised)', () => {
    expect(hits(/bg-\[var\(--color-(sand|mist)\)\]/)).toEqual([])
  })
  it('ghost hover uses --fill-ghost-hover', () => {
    expect(hits(/(?<![\w:-])hover:bg-\[var\(--surface-hover\)\]/)).toEqual([])
  })
  it('--label-blue-text only in label code (use --text-accent)', () => {
    expect(
      hits(
        /--label-blue-text/,
        (rel) => rel === 'utils/formatting.js' || rel === 'constants/colors.js' || /label/i.test(rel),
      ),
    ).toEqual([])
  })
  it('red text uses --text-danger', () => {
    expect(hits(/text-\[var\(--color-red\)\]/)).toEqual([])
  })
  it('--border-focus only appears behind a focus variant (focus never looks like hover/selected)', () => {
    const FOCUS = /(?:^|[:\s`'"])(?:focus|focus-visible|focus-within|peer-focus-visible|group-focus-visible):|has-\[[^\s]*:focus-visible\]:/
    const out = []
    for (const { p, rel } of files) {
      readFileSync(p, 'utf8')
        .split('\n')
        .forEach((line, n) => {
          const re = /(\S*)\[var\(--border-focus\)\]/g
          let m
          while ((m = re.exec(line))) {
            if (!FOCUS.test(m[1])) out.push(`src/${rel}:${n + 1}`)
          }
        })
    }
    expect(out).toEqual([])
  })
  it('focus-state border/outline/ring colours are --border-focus or --fill-accent (focus is blue; --text-danger = error state, DESIGN §6)', () => {
    const out = []
    const cls = /(?:^|[\s`'"])((?:[\w-]+:)*(?:focus|focus-visible|focus-within):(?:border|outline|ring)-\[[^\]\s]+\])/g
    for (const { p, rel } of files) {
      readFileSync(p, 'utf8')
        .split('\n')
        .forEach((line, n) => {
          let m
          while ((m = cls.exec(line))) {
            if (!/var\(--(border-focus|fill-accent|text-danger)\)/.test(m[1])) out.push(`src/${rel}:${n + 1} ${m[1]}`)
          }
        })
    }
    expect(out).toEqual([])
  })
})
