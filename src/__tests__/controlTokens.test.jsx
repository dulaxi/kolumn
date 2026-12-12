// Control heights and layout rhythm are tokens (plan 2026-12-09 Task 4).
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import {
  ICON_BTN,
  ROW_ICON_BTN,
  SIDEBAR_ICON_BTN,
  TOOLBAR_ICON_BTN,
  TOOLBAR_ICON_BTN_GHOST,
} from '../constants/buttonStyles'
import { sourceFiles, stripCssComments } from './designSystemScan'

afterEach(() => cleanup())

const css = readFileSync(join(resolve(__dirname, '..'), 'index.css'), 'utf8')
const cls = (el) => el.className.split(/\s+/)

describe('control height tokens', () => {
  it.each(['sm', 'md'])('Button %s is 28px', (size) => {
    render(<Button size={size}>Go</Button>)
    expect(cls(screen.getByRole('button'))).toContain('h-control')
  })
  it('Button default is 28px', () => {
    render(<Button>Go</Button>)
    expect(cls(screen.getByRole('button'))).toContain('h-control')
  })
  it.each(['lg', 'xl', 'cta'])('Button %s is 40px', (size) => {
    render(<Button size={size}>Go</Button>)
    expect(cls(screen.getByRole('button'))).toContain('h-control-lg')
  })
  it.each([[undefined, 'h-control'], ['filled', 'h-control'], ['large', 'h-control-lg']])(
    'Input %s carries %s',
    (variant, token) => {
      render(<Input variant={variant} aria-label="f" />)
      expect(cls(screen.getByLabelText('f'))).toContain(token)
    },
  )
})

// Every declaration of a custom property in a stylesheet, with the chain of
// block preludes it sits in (outermost first): [{ path, value }]. Reads
// every block, nested ones included, so a second :root block or an @media
// override is seen, not just the first match.
function declarations(sheet, name) {
  const src = stripCssComments(sheet)
  const out = []
  const stack = []
  let start = 0
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (c === '{') {
      stack.push(src.slice(start, i).trim())
      start = i + 1
    } else if (c === '}' || c === ';') {
      const decl = src.slice(start, i).trim()
      const m = decl.match(/^(--[\w-]+)\s*:\s*([\s\S]+)$/)
      if (m && m[1] === name) out.push({ path: [...stack], value: m[2].trim() })
      if (c === '}') stack.pop()
      start = i + 1
    }
  }
  return out
}

describe('declarations()', () => {
  const sheet =
    ':root {\n  --a: 1px;\n}\n@theme {\n  --b: 2px;\n}\n/* :root { --a: 9px; } */\n' +
    ':root { --c: 3px; }\n@media (min-width: 640px) {\n  :root { --a: 4px; }\n}\n[data-theme="dark"] { --c: 5px }'
  it('finds a property in every block, not only the first :root', () => {
    expect(declarations(sheet, '--a')).toEqual([
      { path: [':root'], value: '1px' },
      { path: ['@media (min-width: 640px)', ':root'], value: '4px' },
    ])
    expect(declarations(sheet, '--c')).toEqual([
      { path: [':root'], value: '3px' },
      { path: ['[data-theme="dark"]'], value: '5px' },
    ])
    expect(declarations(sheet, '--b')).toEqual([{ path: ['@theme'], value: '2px' }])
    expect(declarations(sheet, '--missing')).toEqual([])
  })
})

// Placement matters: Tailwind only builds h-/w-/size-control* from @theme;
// --pad-* / --gap-* are theme-independent, so they live once in a plain
// :root and never in a theme or media block (where one theme or width
// would silently differ).
describe('layout token placement', () => {
  const CONTROL = { '--spacing-control-xs': '24px', '--spacing-control': '28px', '--spacing-control-lg': '40px', '--spacing-bar': '45px' }
  const RHYTHM = {
    '--pad-xs': '6px', '--pad-sm': '8px', '--pad-md': '12px', '--pad-lg': '16px', '--pad-xl': '24px',
    '--gap-xs': '8px', '--gap-sm': '12px', '--gap-md': '16px', '--gap-lg': '28px', '--gap-xl': '40px',
  }
  it.each(Object.entries(CONTROL))('%s is declared once, in @theme, as %s', (name, value) => {
    expect(declarations(css, name)).toEqual([{ path: ['@theme'], value }])
  })
  it.each(Object.entries(RHYTHM))('%s is declared once, in a plain :root, as %s', (name, value) => {
    expect(declarations(css, name)).toEqual([{ path: [':root'], value }])
  })
})

// size-control* (DESIGN.md Tokens → Control heights): the square icon
// buttons use it, and every *-control* class in src/ names a declared step
// (a typo such as size-control-md would build nothing and fall back to auto).
describe('size-control coverage', () => {
  it.each([
    ['ICON_BTN', ICON_BTN, 'size-control'],
    ['ROW_ICON_BTN', ROW_ICON_BTN, 'size-control'],
    ['TOOLBAR_ICON_BTN', TOOLBAR_ICON_BTN, 'size-control'],
    ['TOOLBAR_ICON_BTN_GHOST', TOOLBAR_ICON_BTN_GHOST, 'size-control'],
    ['SIDEBAR_ICON_BTN', SIDEBAR_ICON_BTN, 'size-control-xs'],
  ])('%s is a %s square', (_, classes, size) => {
    expect(classes.split(/\s+/)).toContain(size)
  })
  it.each([['icon-sm', 'control'], ['icon-lg', 'control-lg']])('Button %s is a %s square', (size, step) => {
    render(<Button size={size} aria-label="i" />)
    const c = cls(screen.getByRole('button'))
    expect(c).toContain(`h-${step}`)
    expect(c).toContain(`w-${step}`)
  })
  it('every *-control* class names a declared step', () => {
    const steps = new Set()
    for (const { src } of sourceFiles()) {
      for (const m of src.matchAll(/(?<![\w-])(?:min-|max-)?(?:h|w|size)-(control(?:-[a-z]+)?)(?![\w-])/g)) steps.add(m[1])
    }
    expect(steps.size).toBeGreaterThan(0)
    for (const step of steps) expect(declarations(css, `--spacing-${step}`), step).toHaveLength(1)
  })
})

// The 45px bar (DESIGN.md Tokens → Control heights): one token for the
// sidebar logo row (and its fallback / loading copies), the desktop page
// header and the sidebar footer.
describe('the 45px bar', () => {
  const read = (p) => readFileSync(join(resolve(__dirname, '..'), p), 'utf8')
  it.each([
    'components/layout/Header.jsx',
    'components/layout/Sidebar.jsx',
    'components/layout/SidebarBottom.jsx',
    'components/layout/SidebarFallback.jsx',
    'components/layout/RouteLoadingShell.jsx',
  ])('%s uses h-bar, not a literal', (file) => {
    const src = read(file)
    expect(src).toMatch(/(?<![\w-])(?:min-)?h-bar(?![\w-])/)
    expect(src).not.toMatch(/h-\[45px\]/)
  })
})
