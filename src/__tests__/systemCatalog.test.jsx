// The design-system catalog (/sandbox/system) must show everything the
// system defines. Each rule reads the source of truth (index.css, the ui/
// folder) and asserts the catalog has an entry, so a new token or a new
// primitive without one fails here.
import { describe, it, expect, beforeAll, vi } from 'vitest'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
// Vitest turns a stylesheet's `?raw` import into ''; hand the page the real file.
vi.mock('../pages/sandbox/indexCssText', async () => {
  const { readFileSync } = await import('node:fs')
  const { resolve } = await import('node:path')
  return { default: readFileSync(resolve(__dirname, '../index.css'), 'utf8') }
})

import SystemCatalog from '../pages/sandbox/SystemCatalog'

const SRC = resolve(__dirname, '..')
const css = readFileSync(resolve(SRC, 'index.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

// Every `--name: value;` declaration, first value wins.
const decls = new Map()
for (const [, name, value] of css.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
  if (!decls.has(name)) decls.set(name, value.trim())
}
const names = (re) => [...decls.keys()].filter((n) => re.test(n))
const isColour = (v) => /^(#|rgba?\(|hsla?\(|color-mix\()/.test(v)

// Non-component helper files in ui/, exempt by name and for a stated reason.
const HELPER_FILES = {
  'skeletonClock.js': 'module-state clock shared by Skeleton; no UI of its own',
  'menuKeys.js': 'the ARIA menu keyboard pattern shared by Popover menus and Menu.Sub; no UI of its own',
  'popoverLayers.js': "context Popover provides so Menu.Sub's portalled panel counts as inside; no UI of its own",
  profilePicture: 'drawings, colours and registry behind ProfilePicture; no component of its own',
  'presence.js': 'keeps a mounted-while-open dialog through its 200ms close; renders its child, no UI of its own',
}

let root
beforeAll(() => {
  const r = render(
    <MemoryRouter>
      <SystemCatalog />
    </MemoryRouter>,
  )
  // RTL unmounts after each test; keep a static copy of the rendered page.
  root = document.createElement('div')
  root.innerHTML = r.container.innerHTML
  r.unmount()
})

const has = (attr, value) => root.querySelector(`[${attr}="${value}"]`)

describe('system catalog', () => {
  it('has a theme toggle at the top', () => {
    expect(root.querySelector('[role="radiogroup"][aria-label="Theme"]')).not.toBeNull()
  })

  it('shows every type role, app and marketing', () => {
    const roles = names(/^--text-[a-z-]+$/).filter(
      (n) => !n.includes('--line-height') && !isColour(decls.get(n)) && /(px|rem|clamp)/.test(decls.get(n)),
    )
    expect(roles.length).toBeGreaterThanOrEqual(15)
    for (const n of roles) expect(has('data-token', n), n).not.toBeNull()
  })

  it('shows every font family', () => {
    for (const n of names(/^--font-/)) expect(has('data-token', n), n).not.toBeNull()
  })

  it('shows every radius step', () => {
    for (const n of names(/^--radius-[a-z0-9]+$/)) expect(has('data-token', n), n).not.toBeNull()
  })

  it('shows every control height and the bar', () => {
    for (const n of names(/^--spacing-(control|bar)/)) expect(has('data-token', n), n).not.toBeNull()
  })

  it('shows every pad and gap step', () => {
    const steps = names(/^--(pad|gap)-/)
    expect(steps).toHaveLength(10)
    for (const n of steps) expect(has('data-token', n), n).not.toBeNull()
  })

  it('shows every shadow token, the overlay ring and the focus halos', () => {
    for (const n of [...names(/^--shadow-/), '--overlay-ring', '--focus-halo', '--focus-halo-danger']) {
      expect(has('data-token', n), n).not.toBeNull()
    }
  })

  it('shows every --dur-* and --ease-* token', () => {
    const motion = names(/^--(dur|ease)-/)
    expect(motion.length).toBeGreaterThan(10)
    for (const n of motion) expect(has('data-token', n), n).not.toBeNull()
  })

  it('shows every colour token, in groups', () => {
    const colours = [...decls].filter(([, v]) => isColour(v)).map(([n]) => n)
    expect(colours.length).toBeGreaterThan(100)
    for (const n of colours) expect(has('data-token', n), n).not.toBeNull()
    for (const g of ['palette', 'surface', 'border', 'text', 'fill']) {
      expect(has('data-colour-group', g), g).not.toBeNull()
    }
  })

  it('has one data-catalog block for every ui/ component', () => {
    const files = readdirSync(resolve(SRC, 'components/ui'))
    const components = files.filter((f) => f.endsWith('.jsx')).map((f) => f.replace(/\.jsx$/, ''))
    const helpers = files.filter((f) => !f.endsWith('.jsx'))
    expect(components.length).toBeGreaterThan(25)
    for (const name of components) expect(has('data-catalog', name), `${name} has no catalog block`).not.toBeNull()
    // A non-component file must be exempted by name, with a reason.
    for (const f of helpers) expect(HELPER_FILES, `${f} is neither a component nor a named helper`).toHaveProperty(f)
  })

  it('names no block that is not a ui/ component', () => {
    const files = new Set(readdirSync(resolve(SRC, 'components/ui')).map((f) => f.replace(/\.jsx$/, '')))
    for (const el of root.querySelectorAll('[data-catalog]')) {
      expect(files.has(el.getAttribute('data-catalog')), el.getAttribute('data-catalog')).toBe(true)
    }
  })

  it('is mounted only behind import.meta.env.DEV', () => {
    const app = readFileSync(resolve(SRC, 'App.jsx'), 'utf8')
    expect(app).toMatch(/import\.meta\.env\.DEV && \(\s*<Route path="\/sandbox\/system"/)
  })
})
