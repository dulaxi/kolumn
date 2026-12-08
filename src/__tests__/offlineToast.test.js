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

// Toast colours are tokens (DESIGN.md §6). The hue meanings are pinned twice:
// toast.js must name the right token, and index.css must give that token the
// right theme-stable value.
const css = fs.readFileSync(path.resolve(__dirname, '../index.css'), 'utf8')
const lightBlock = css.slice(css.indexOf(':root, [data-theme="light"]'), css.indexOf('[data-theme="dark"]'))
const darkBlocks = css.slice(css.indexOf('[data-theme="dark"]'))
const tokenValue = (name) => lightBlock.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1].trim()

describe('toast hue semantics (error-style-decisions-3, 1B + 2B)', () => {
  it('delete is red (destructive receipt), no longer copper', () => {
    showToast.delete('Task deleted — undo?')
    const opts = toast.mock.calls.at(-1)[1]
    expect(opts.style.background).toBe('var(--toast-delete-bg)')
    expect(opts.style.border).toBe('1px solid var(--toast-ink)')
    expect(tokenValue('--toast-delete-bg')).toBe('#B53333')
    expect(tokenValue('--toast-ink')).toBe('#1B1B18')
  })

  it('overdue is honey with ink text (time warning), no longer copper', () => {
    showToast.overdue('Card is overdue')
    const opts = toast.mock.calls.at(-1)[1]
    expect(opts.style.background).toBe('var(--toast-warn-bg)')
    expect(opts.style.color).toBe('var(--toast-ink)')
    expect(tokenValue('--toast-warn-bg')).toBe('#F2B33D')
  })

  it('error stays copper (failure hue)', () => {
    showToast.error('Failed')
    expect(toast.mock.calls.at(-1)[1].style.background).toBe('var(--toast-error-bg)')
    expect(tokenValue('--toast-error-bg')).toBe('#C27A4A')
  })

  it('saturated fills, ink, paper and shadow are theme-stable (not redeclared in dark)', () => {
    for (const t of ['--toast-ink', '--toast-paper', '--toast-success-bg', '--toast-error-bg', '--toast-delete-bg', '--toast-warn-bg', '--toast-shadow']) {
      expect(tokenValue(t)).toBeTruthy()
      expect(darkBlocks).not.toMatch(new RegExp(`${t}:`))
    }
  })

  it('toast.js names no hex colour', () => {
    const src = fs.readFileSync(path.resolve(__dirname, '../utils/toast.js'), 'utf8')
    expect(src).not.toMatch(/#[0-9A-Fa-f]{3,8}\b/)
  })

  it('pale fills (info, archive) theme via tokens including the border', () => {
    showToast.info('Syncing')
    let opts = toast.mock.calls.at(-1)[1]
    expect(opts.style.background).toBe('var(--toast-info-bg)')
    expect(opts.style.border).toBe('1px solid var(--toast-pale-border)')

    showToast.archive('Task archived')
    opts = toast.mock.calls.at(-1)[1]
    expect(opts.style.background).toBe('var(--toast-archive-bg)')
    expect(opts.style.border).toBe('1px solid var(--toast-pale-border)')
  })
})
