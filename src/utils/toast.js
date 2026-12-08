import toast from 'react-hot-toast'
import { createElement } from 'react'

const BASE = {
  fontFamily: 'var(--font-mono)',
  fontSize: '12px',
  borderRadius: '10px',
  padding: '10px 14px',
  boxShadow: 'var(--toast-shadow)',
  width: '420px',
  maxWidth: '420px',
  border: '1px solid var(--toast-ink)',
}

// Every colour is a token in index.css (DESIGN.md §6). The saturated fills,
// ink, paper and shadow are theme-stable (declared once, not redeclared in
// dark); only the two pale fills and their border theme.
const INK = 'var(--toast-ink)'
const PAPER = 'var(--toast-paper)'

function phIcon(name, color) {
  return createElement('i', {
    className: `ph ph-${name}`,
    style: {
      fontSize: '18px',
      lineHeight: '18px',
      flexShrink: 0,
      color,
    },
  })
}

function dismissBtn(id, color) {
  return createElement('button', {
    onClick: () => toast.dismiss(id),
    style: {
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      padding: 0,
      marginLeft: 'auto',
      flexShrink: 0,
      display: 'flex',
      alignItems: 'center',
      opacity: 0.7,
    },
    onMouseEnter: (e) => { e.currentTarget.style.opacity = 1 },
    onMouseLeave: (e) => { e.currentTarget.style.opacity = 0.7 },
  }, phIcon('x', color))
}

function render(message, iconName, colors, t) {
  return createElement('div', {
    style: { display: 'flex', alignItems: 'center', gap: '10px', width: '100%' },
  },
    phIcon(iconName, colors.color),
    createElement('span', { style: { flex: 1, textAlign: 'left' } }, message),
    dismissBtn(t.id, colors.color),
  )
}

function make(iconName, bg, color, duration, styleOverride) {
  const colors = { color }
  return (message, opts) =>
    toast((t) => render(message, iconName, colors, t), {
      duration,
      ...opts,
      style: { ...BASE, background: bg, color, ...styleOverride },
    })
}

// Inline SVG instead of the ph webfont: this toast renders while the
// network is down, so the CDN icon font may never have loaded (first
// glyph use triggers the font fetch — guaranteed to fail offline).
function wifiSlashIcon(color) {
  return createElement(
    'svg',
    {
      width: 18,
      height: 18,
      viewBox: '0 0 18 18',
      fill: 'none',
      strokeWidth: 1.4,
      strokeLinecap: 'round',
      // Colour via style, not the presentation attribute, so a CSS var
      // resolves.
      style: { flexShrink: 0, stroke: color },
      'aria-hidden': true,
    },
    createElement('path', { d: 'M2.5 7.5a10 10 0 0 1 13 0' }),
    createElement('path', { d: 'M5 10.2a6.5 6.5 0 0 1 8 0' }),
    createElement('circle', { cx: 9, cy: 13.4, r: 1, stroke: 'none', style: { fill: color } }),
    createElement('line', { x1: 3, y1: 2.5, x2: 15, y2: 15.5 }),
  )
}

// Offline is a *state*, not an event: a warn-styled toast that stays
// until connectivity returns (duration: Infinity, no dismiss button —
// the user can't dismiss being offline). The pulse dot encodes
// "ongoing". Dismissed programmatically via showToast.dismiss(id).
function offlineToast(message) {
  return toast(
    () =>
      createElement(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '10px', width: '100%' } },
        createElement('span', { className: 'toast-pulse-dot' }),
        wifiSlashIcon(INK),
        createElement('span', { style: { flex: 1, textAlign: 'left' } }, message),
      ),
    {
      duration: Infinity,
      style: { ...BASE, background: 'var(--toast-warn-bg)', color: INK },
    },
  )
}

// Hue = meaning (decision: error-style-decisions-3.html, 1B):
// lime = positive, copper = failure, red = destructive receipt,
// honey = warning/time. Saturated fills are theme-stable with the ink
// border in both themes (the fill separates itself); the two pale fills
// (info, archive) theme via --toast-* tokens, incl. the brighter border
// they need to separate from a dark page. CSS vars resolve fine inside
// react-hot-toast's inline styles.
const PALE = { border: '1px solid var(--toast-pale-border)' }

export const showToast = {
  success: make('check-circle',   'var(--toast-success-bg)', INK, 3000),
  error:   make('warning-circle', 'var(--toast-error-bg)', PAPER, 4000),
  delete:  make('trash',          'var(--toast-delete-bg)', PAPER, 5000),
  archive: make('archive', 'var(--toast-archive-bg)', 'var(--toast-archive-text)', 3000, PALE),
  restore: make('arrow-counter-clockwise', 'var(--toast-success-bg)', INK, 3000),
  info:    make('info', 'var(--toast-info-bg)', 'var(--toast-info-text)', 3000, PALE),
  // Warning fill is amber, brighter than --color-honey (see the token).
  warn:    make('warning',         'var(--toast-warn-bg)', INK, 4000),
  overdue: make('alarm',           'var(--toast-warn-bg)', INK, 5000),
  offline: offlineToast,
  dismiss: (id) => toast.dismiss(id),
}
