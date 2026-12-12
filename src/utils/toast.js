import toast from 'react-hot-toast'
import { createElement } from 'react'

// claude.ai's toast (measured 2026-12-09, DESIGN.md §6): one neutral
// popover card for every kind — hairline border, overlay shadow, 14px
// body sans, 12px radius. Meaning lives in the icon's colour alone, so a
// toast never outweighs the page it sits on. Every value is a token.
const BASE = {
  fontFamily: 'var(--font-sans)',
  fontSize: '14px',
  lineHeight: '20px',
  borderRadius: 'var(--radius-xl)',
  padding: '10px 14px',
  boxShadow: 'var(--shadow-overlay)',
  width: '420px',
  maxWidth: '420px',
  border: '1px solid var(--border-default)',
  background: 'var(--surface-popover)',
  color: 'var(--text-primary)',
}

// Icon hue = meaning: danger for failure and destructive receipts, warning
// for warnings and time, plain text colour for everything else.
const NEUTRAL = 'var(--text-primary)'
const DANGER = 'var(--text-danger)'
const WARNING = 'var(--text-warning)'
const DISMISS = 'var(--text-secondary)'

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

function dismissBtn(id) {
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
  }, phIcon('x', DISMISS))
}

function render(message, iconName, iconColor, t) {
  return createElement('div', {
    style: { display: 'flex', alignItems: 'center', gap: '10px', width: '100%' },
  },
    phIcon(iconName, iconColor),
    createElement('span', { style: { flex: 1, textAlign: 'left' } }, message),
    dismissBtn(t.id),
  )
}

function make(iconName, iconColor, duration) {
  return (message, opts) =>
    toast((t) => render(message, iconName, iconColor, t), {
      duration,
      ...opts,
      style: BASE,
    })
}

// A receipt you can take back: the neutral card, the message and an inline
// "Undo" text button. Undo runs once, then the toast goes.
function undoableToast(message, onUndo, opts) {
  let used = false
  return toast((t) => createElement('div', {
    style: { display: 'flex', alignItems: 'center', gap: '10px', width: '100%' },
  },
    phIcon('arrow-counter-clockwise', NEUTRAL),
    createElement('span', { style: { flex: 1, textAlign: 'left' } }, message),
    createElement('button', {
      type: 'button',
      onClick: () => {
        if (used) return
        used = true
        toast.dismiss(t.id)
        onUndo()
      },
      style: {
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        padding: 0,
        flexShrink: 0,
        font: 'inherit',
        fontWeight: 500,
        color: NEUTRAL,
      },
      onMouseEnter: (e) => { e.currentTarget.style.textDecoration = 'underline' },
      onMouseLeave: (e) => { e.currentTarget.style.textDecoration = 'none' },
    }, 'Undo'),
    dismissBtn(t.id),
  ), {
    duration: 6000,
    ...opts,
    style: BASE,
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
        createElement('span', { className: 'toast-pulse-dot', style: { color: WARNING } }),
        wifiSlashIcon(WARNING),
        createElement('span', { style: { flex: 1, textAlign: 'left' } }, message),
      ),
    {
      duration: Infinity,
      style: BASE,
    },
  )
}

export const showToast = {
  success: make('check-circle',            NEUTRAL, 3000),
  error:   make('warning-circle',          DANGER,  4000),
  delete:  make('trash',                   DANGER,  5000),
  archive: make('archive',                 NEUTRAL, 3000),
  restore: make('arrow-counter-clockwise', NEUTRAL, 3000),
  info:    make('info',                    NEUTRAL, 3000),
  warn:    make('warning',                 WARNING, 4000),
  overdue: make('alarm',                   WARNING, 5000),
  offline: offlineToast,
  undoable: undoableToast,
  dismiss: (id) => toast.dismiss(id),
}
