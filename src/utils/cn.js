import { extendTailwindMerge, validators } from 'tailwind-merge'

// cn(...inputs): join class names (strings, falsy, nested arrays) and let a
// later class beat an earlier one it conflicts with, so a caller's `py-0`
// really replaces a primitive's base `py-16` (DESIGN.md §11, 2026-12-10).
//
// tailwind-merge only knows Tailwind's default scales. Kolumn's @theme
// (src/index.css) replaces several of them, so the merger is taught each
// custom step here. These lists must match @theme exactly —
// cnThemeSync.test.js fails if a token is added or removed on one side only:
//   - text roles (--text-*): without them `text-body` reads as a colour and
//     would knock out `text-[var(--text-primary)]`.
//   - radius steps (--radius-*), spacing steps (--spacing-control*, -bar),
//     the one theme shadow and the easings; Kolumn's var() shadows are
//     shadows, not shadow colours.
// Two Kolumn rules on top of the defaults:
//   - An arbitrary `text-[…]` is a colour when it names a colour variable
//     (`var(--text-*)`, `var(--color-*)`, …) or carries a `color:` label, and
//     a size only when it is a length (`text-[13px]`, `text-[clamp(…)]`).
//   - A size role does not clear an earlier `leading-*`: Tailwind v4's
//     `leading-*` beats the role's own line height whatever the class order,
//     and Kolumn uses that on purpose (the allow-listed leading overrides).

export const TEXT_ROLES = [
  'micro', 'caption', 'footnote', 'body', 'prose', 'composer', 'reading', 'heading',
  'page-title', 'hero',
  'mk-display', 'mk-title', 'mk-article', 'mk-section', 'mk-lead', 'mk-copy',
]
export const RADII = [
  'md', 'lg', 'field', 'xl', 'menu', '2xl', 'bubble', 'sheet', '3xl', 'panel', 'auth',
]
export const SPACING = ['control-xs', 'control', 'control-lg', 'bar']
export const SHADOWS = ['raised'] // the only --shadow-* in @theme; the rest are var() values
export const EASES = ['enter', 'exit', 'drawer', 'hover', 'standard', 'fade', 'decelerate', 'out-quart', 'snap', 'opacity']
export const BREAKPOINTS = ['nav-tablet', 'nav-desktop']
export const TRACKING = ['eyebrow'] // --tracking-eyebrow, the marketing eyebrow

// `text-[var(--text-primary)]`, `text-[var(--color-ink)]`,
// `text-[var(--accent-sparkle)]`, `text-[color:…]`, `text-[#fff]`, `text-[rgba(…)]`.
const ARBITRARY = /^\[(?:([\w-]+):)?(.+)\]$/
const COLOUR_VALUE = /^(?:var\(--(?:text|color|accent|fill|surface|border|icon)-[\w-]+\)|#[0-9a-f]{3,8}|(?:rgba?|hsla?|oklch|oklab|color-mix|light-dark)\(.+\)|currentColor|transparent|inherit)$/i

export function isArbitraryTextColour(value) {
  const m = ARBITRARY.exec(value)
  if (!m) return false
  if (m[1]) return m[1] === 'color'
  return COLOUR_VALUE.test(m[2])
}

// `shadow-[var(--overlay-ring),var(--shadow-overlay)]`, `shadow-[var(--focus-halo)]`:
// Kolumn's shadow variables. tailwind-merge would read a bare var() as a
// shadow colour; Tailwind emits them as box-shadow, so `shadow-none` must
// replace them.
const SHADOW_VAR = /^\[var\(--(?:shadow|overlay-ring|focus-halo)[\w-]*\)(?:,var\(--[\w-]+\))*\]$/
const isShadowVar = (value) => SHADOW_VAR.test(value)

function isArbitraryTextSize(value) {
  return validators.isArbitraryLength(value) && !isArbitraryTextColour(value)
}

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      radius: RADII,
      spacing: SPACING,
      shadow: SHADOWS,
      ease: EASES,
      breakpoint: BREAKPOINTS,
      tracking: TRACKING,
    },
    classGroups: {
      'text-color': [{ text: [isArbitraryTextColour] }],
      shadow: [{ shadow: [isShadowVar] }],
    },
  },
  override: {
    classGroups: {
      'font-size': [
        { text: ['base', ...TEXT_ROLES, validators.isArbitraryVariableLength, isArbitraryTextSize] },
      ],
    },
    conflictingClassGroups: {
      'font-size': [],
    },
  },
})

function flatten(inputs, out) {
  for (const input of inputs) {
    if (!input) continue
    if (Array.isArray(input)) flatten(input, out)
    else if (typeof input === 'string') out.push(input)
  }
  return out
}

export function cn(...inputs) {
  return twMerge(flatten(inputs, []).join(' '))
}

export default cn
