// App-wide Phosphor defaults. One icon language: regular weight, 20px.
// Chrome that needs a smaller glyph passes size={16}; display icons pass 32/48.
export const ICON_DEFAULTS = { weight: 'regular', size: 20 }

// Marketing pages render without ICON_DEFAULTS (the prerender entry has no
// provider, and their icons are sized by 1em/explicit props). Mirrors
// Phosphor's own defaults so client and prerendered markup stay identical.
export const MARKETING_ICON_DEFAULTS = {
  color: 'currentColor',
  size: '1em',
  weight: 'regular',
  mirrored: false,
}
