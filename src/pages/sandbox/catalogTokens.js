// Reads src/index.css (as raw text) so the catalog shows every token that
// exists, not a hand-kept copy. Dev-only: imported by SystemCatalog only.
import css from './indexCssText'

const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '')

// name -> first declared value (the light/theme-independent one).
export const TOKENS = (() => {
  const map = new Map()
  for (const [, name, value] of stripped.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    if (!map.has(name)) map.set(name, value.trim().replace(/\s+/g, ' '))
  }
  return map
})()

// Tailwind only emits an @theme variable that some scanned file mentions.
// The catalog builds its var() names at runtime, so a token no app file
// uses would show as blank — the docs/ mockups used to keep these alive
// until index.css's `@source not "../docs"`. Name them here.
export const CATALOG_ONLY_TOKENS = ['--color-walnut']

const COLOUR_VALUE = /^(#|rgba?\(|hsla?\(|color-mix\()/

export function isColour(value) {
  return COLOUR_VALUE.test(value)
}

// Colour tokens grouped by what they are for (prefix), in file order.
const GROUPS = [
  ['palette', 'Palette', (n) => n.startsWith('--color-')],
  ['surface', 'Surfaces', (n) => n.startsWith('--surface-')],
  ['border', 'Borders', (n) => n.startsWith('--border-')],
  ['text', 'Text', (n) => n.startsWith('--text-')],
  ['fill', 'Fills', (n) => n.startsWith('--fill-')],
  ['button', 'Buttons', (n) => n.startsWith('--btn-')],
  ['accent', 'Accents', (n) => n.startsWith('--accent-')],
  ['label', 'Labels', (n) => n.startsWith('--label-')],
  ['profile', 'Profile slots', (n) => n.startsWith('--profile-')],
  ['other', 'Other', () => true],
]

export function colourGroups() {
  const out = GROUPS.map(([id, title]) => ({ id, title, tokens: [] }))
  for (const [name, value] of TOKENS) {
    if (!isColour(value)) continue
    const i = GROUPS.findIndex(([, , test]) => test(name))
    out[i].tokens.push({ name, value })
  }
  return out.filter((g) => g.tokens.length)
}
