import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const css = readFileSync(resolve(__dirname, '../index.css'), 'utf8')

/** Bodies of every top-level block whose selector matches `selRe`. */
function blocks(selRe) {
  const out = []
  const re = /(^|\n)([^\n{}]+)\{/g
  let m
  while ((m = re.exec(css))) {
    if (!selRe.test(m[2])) continue
    let depth = 1
    let i = re.lastIndex
    while (depth && i < css.length) {
      if (css[i] === '{') depth++
      else if (css[i] === '}') depth--
      i++
    }
    out.push(css.slice(re.lastIndex, i - 1))
  }
  return out
}

function lastDecl(bodies, name) {
  let val = null
  const re = new RegExp(`(?:^|[\\s;{])${name.replace(/-/g, '\\-')}\\s*:\\s*([^;]+);`, 'g')
  for (const b of bodies) {
    let m
    while ((m = re.exec(b))) val = m[1].trim()
  }
  return val
}

const norm = (s) => s.replace(/\s+/g, '').toLowerCase().replace(/0\.(\d)/g, '.$1')

function tok(theme, name) {
  if (theme === 'dark') {
    return lastDecl(blocks(/^\[data-theme="dark"\]\s*$/), name)
  }
  return (
    lastDecl(blocks(/^:root, \[data-theme="light"\]\s*$/), name) ??
    lastDecl(blocks(/^@theme\s*$/), name)
  )
}

const L = (a) => `rgba(27,27,24,${a})`
const D = (a) => `rgba(240,237,232,${a})`

const TABLE = [
  ['--surface-page', '#FCFBF9', '#1C1B19'],
  ['--surface-board', '#FCFBF9', '#1C1B19'],
  ['--surface-sidebar', '#F7F5F2', '#22211F'],
  ['--surface-card', '#FFFFFF', '#22211F'],
  ['--surface-popover', '#FFFFFF', '#33322F'],
  ['--surface-raised', '#F1F0EE', '#292825'],
  ['--surface-hover', '#EBEAE8', '#2C2B28'],
  ['--text-primary', L('.92'), D('.93')],
  ['--text-secondary', L('.62'), D('.60')],
  ['--text-muted', L('.62'), D('.60')],
  ['--text-faint', L('.54'), D('.455')],
  ['--text-disabled', L('.35'), D('.35')],
  ['--border-subtle', L('.08'), D('.06')],
  ['--border-default', L('.12'), D('.12')],
  ['--color-sand', L('.12'), D('.12')],
  ['--color-mist', L('.20'), D('.20')],
  ['--fill-ghost-hover', L('.05'), D('.075')],
  ['--fill-field', L('.05'), D('.05')],
  ['--fill-secondary', L('.06'), D('.12')],
  ['--fill-secondary-hover', L('.085'), D('.18')],
  ['--color-mauve-cream', '#F0E8EB', '#2E2832'],
  ['--btn-primary-bg', '#1B1B18', '#EDEAE5'],
  ['--btn-primary-text', '#FFFFFF', '#1C1B19'],
  ['--tooltip-bg', '#1B1B18', '#33322F'],
  ['--tooltip-fg', '#FFFFFF', 'var(--text-primary)'],
  ['--text-accent', '#1757AC', '#6AABF1'],
  ['--fill-accent', '#257DE0', '#257DE0'],
  ['--border-focus', '#257DE0', '#257DE0'],
  ['--focus-halo', '0 0 6px 1px rgba(37,125,224,.12)', '0 0 6px 1px rgba(37,125,224,.12)'],
  ['--text-danger', '#A42528', '#F49090'],
  ['--color-red', '#C83839', '#DC3C3D'],
  ['--text-warning', '#895902', '#E49C06'],
  ['--color-cream', '#F1F0EE', '#292825'],
  ['--color-cream-dark', '#EBEAE8', '#2C2B28'],
  ['--ink', '#1B1B18', '#E8E5E0'],
  ['--ink-soft', '#5C5C57', '#B0ADA7'],
]

describe('Claude palette tokens', () => {
  it.each(['light', 'dark'])('%s values match the spec', (theme) => {
    const i = theme === 'light' ? 1 : 2
    const bad = TABLE.filter(([n, ...v]) => {
      const got = tok(theme, n)
      return got == null || norm(got) !== norm(v[i - 1])
    }).map(([n, ...v]) => `${n}: want ${v[i - 1]}, got ${tok(theme, n)}`)
    expect(bad).toEqual([])
  })

  const SURFACES = [
    '--surface-page', '--surface-board', '--surface-sidebar', '--surface-card',
    '--surface-popover', '--surface-raised', '--surface-hover',
  ]

  it.each(['light', 'dark'])('%s surfaces stay opaque', (theme) => {
    for (const s of SURFACES) expect(tok(theme, s)).toMatch(/^#[0-9a-fA-F]{6}$/)
  })

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const lin = (c) => {
    c /= 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
  const contrast = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
    return (x + 0.05) / (y + 0.05)
  }
  const over = (rgba, bg) => {
    const m = rgba.match(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/)
    const a = Number(m[4])
    return [1, 2, 3].map((i) => Number(m[i]) * a + bg[i - 1] * (1 - a))
  }

  it.each(['light', 'dark'])('%s text contrast', (theme) => {
    const min = { '--text-primary': 4.5, '--text-secondary': 4.5, '--text-faint': 3 }
    for (const s of SURFACES) {
      const bg = hex(tok(theme, s))
      for (const [t, need] of Object.entries(min)) {
        const c = contrast(over(tok(theme, t), bg), bg)
        expect(c, `${theme} ${t} on ${s}: ${c.toFixed(2)}`).toBeGreaterThanOrEqual(need)
      }
    }
  })

  it('toasts untouched', () => {
    expect(tok('light', '--toast-delete-bg')).toBe('#B53333')
    expect(tok('light', '--toast-paper')).toBe('#FAF8F6')
  })
})
