import { describe, it, expect, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

vi.mock('react-hot-toast', () => {
  const toast = vi.fn(() => 'toast-id-1')
  toast.dismiss = vi.fn()
  return { default: toast }
})

import toast from 'react-hot-toast'
import { showToast } from '../utils/toast'

describe('showToast.offline', () => {
  it('creates a persistent (Infinity) toast and returns its id', () => {
    const id = showToast.offline("You're offline")
    expect(id).toBe('toast-id-1')
    const opts = toast.mock.calls.at(-1)[1]
    expect(opts.duration).toBe(Infinity)
  })

  it('dismiss proxies to react-hot-toast', () => {
    showToast.dismiss('toast-id-1')
    expect(toast.dismiss).toHaveBeenCalledWith('toast-id-1')
  })
})

// Toasts follow claude.ai (DESIGN.md §6, 2026-12-09): one neutral popover
// card for every kind; only the icon carries meaning.
const NEUTRAL_CARD = {
  background: 'var(--surface-popover)',
  color: 'var(--text-primary)',
  border: '1px solid var(--border-default)',
  borderRadius: 'var(--radius-xl)',
  fontFamily: 'var(--font-sans)',
  fontSize: '14px',
  boxShadow: 'var(--shadow-overlay)',
}

// The toast body is a render function; render it and read the icon's colour.
function iconColor() {
  const [renderFn] = toast.mock.calls.at(-1)
  const el = renderFn({ id: 'x' })
  return el.props.children[0].props.style.color
}

describe('toast style (claude.ai neutral card)', () => {
  it.each(['success', 'error', 'delete', 'archive', 'restore', 'info', 'warn', 'overdue'])(
    '%s is the neutral card',
    (kind) => {
      showToast[kind]('msg')
      expect(toast.mock.calls.at(-1)[1].style).toMatchObject(NEUTRAL_CARD)
    },
  )

  it('offline is the neutral card too', () => {
    showToast.offline("You're offline")
    expect(toast.mock.calls.at(-1)[1].style).toMatchObject(NEUTRAL_CARD)
  })

  it('icon hue = meaning: danger for failure and delete, warning for warn and overdue', () => {
    showToast.error('Failed'); expect(iconColor()).toBe('var(--text-danger)')
    showToast.delete('Deleted'); expect(iconColor()).toBe('var(--text-danger)')
    showToast.warn('Careful'); expect(iconColor()).toBe('var(--text-warning)')
    showToast.overdue('Overdue'); expect(iconColor()).toBe('var(--text-warning)')
    showToast.success('Saved'); expect(iconColor()).toBe('var(--text-primary)')
  })

  it('toast.js names no hex colour', () => {
    const src = fs.readFileSync(path.resolve(__dirname, '../utils/toast.js'), 'utf8')
    expect(src).not.toMatch(/#[0-9A-Fa-f]{3,8}\b/)
  })

  it('the old saturated toast tokens are gone', () => {
    const css = fs.readFileSync(path.resolve(__dirname, '../index.css'), 'utf8')
    expect(css).not.toMatch(/--toast-/)
  })
})
