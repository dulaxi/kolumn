// Animation audit (owner pick 2026-12-14, "Match all 8"): Kolumn's motion
// matches claude.ai's, measured live with document.getAnimations().
// DESIGN.md §7 records each value.
import { describe, test, expect, afterEach, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { render, screen, cleanup, fireEvent, act } from '@testing-library/react'
import Popover from '../components/ui/Popover'
import Tooltip from '../components/ui/Tooltip'
import { MODAL_EXIT_MS, OVERLAY_EXIT_MS } from '../constants/motion'

const root = resolve(__dirname, '..')
const css = readFileSync(resolve(root, 'index.css'), 'utf8')
const src = (p) => readFileSync(resolve(root, p), 'utf8')
const theme = (name) => css.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1].trim()
const rule = (selector) => {
  const i = css.indexOf(`${selector} {`)
  return i < 0 ? '' : css.slice(i, css.indexOf('}', i))
}

afterEach(cleanup)

describe('claude.ai motion', () => {
  test('1 · menus and dropdowns open and close instantly', () => {
    const { rerender } = render(<Popover open panel={<p>Rows</p>}><button>⋯</button></Popover>)
    const panel = screen.getByRole('dialog')
    expect(panel.className).not.toMatch(/animate-/)
    rerender(<Popover open={false} panel={<p>Rows</p>}><button>⋯</button></Popover>)
    expect(screen.queryByRole('dialog')).toBeNull() // no exit animation to wait out
    // The submenu, the label picker and the icon picker's desktop panel don't animate either.
    expect(src('components/ui/Menu.jsx')).not.toMatch(/animate-dropdown/)
    expect(src('components/board/LabelAutocomplete.jsx')).not.toMatch(/animate-dropdown/)
    expect(src('components/board/IconPicker.jsx')).not.toMatch(/animate-dropdown/)
  })

  test('1 · the marketing nav keeps its dropdown motion (claude.com)', () => {
    expect(src('components/marketing/MarketingNav.jsx')).toMatch(/motion="dropdown"/)
    render(<Popover open motion="dropdown" panel={<p>Links</p>}><button>Product</button></Popover>)
    expect(screen.getByRole('dialog').className).toMatch(/animate-dropdown/)
  })

  test('2 · tooltip: waits 400ms, then 120ms fade (opacity curve) + grow from 98% (snap curve)', () => {
    vi.useFakeTimers()
    try {
      render(<Tooltip content="New board"><button>+</button></Tooltip>)
      fireEvent.mouseEnter(screen.getByRole('button'))
      act(() => { vi.advanceTimersByTime(399) })
      expect(screen.queryByRole('tooltip')).toBeNull()
      act(() => { vi.advanceTimersByTime(1) })
      expect(screen.getByRole('tooltip').className).toMatch(/animate-tooltip-in/)
    } finally {
      vi.useRealTimers()
    }
    expect(theme('--dur-overlay-in')).toBe('120ms')
    expect(theme('--dur-overlay-out')).toBe('120ms')
    expect(OVERLAY_EXIT_MS).toBe(120)
    expect(theme('--ease-opacity')).toBe('cubic-bezier(0.1, 1.18, 0, 1)')
    expect(theme('--ease-snap')).toBe('cubic-bezier(0.32, 0.72, 0, 1)')
    expect(rule('.animate-tooltip-in')).toMatch(/overlayFadeIn var\(--dur-overlay-in\) var\(--ease-opacity\)[\s\S]*overlayGrowIn var\(--dur-overlay-in\) var\(--ease-snap\)/)
    expect(css).toMatch(/@keyframes overlayGrowIn \{ from \{ scale: 0\.98; \}/)
  })

  test('3 · dialog: 200ms both ways, fade + grow from 98%, no slide', () => {
    expect(theme('--dur-modal-in')).toBe('200ms')
    expect(theme('--dur-modal-out')).toBe('200ms')
    expect(MODAL_EXIT_MS).toBe(200)
    expect(theme('--ease-out-quart')).toBe('cubic-bezier(0.165, 0.84, 0.44, 1)')
    const open = rule('[data-modal-backdrop][data-animated] > [role] > *')
    expect(open).toMatch(/overlayFadeIn var\(--dur-modal-in\) var\(--ease-opacity\)/)
    expect(open).toMatch(/overlayGrowIn var\(--dur-modal-in\) var\(--ease-out-quart\)/)
    expect(css).not.toMatch(/@keyframes modal(In|Out)/) // the old 96% + 4px rise is gone
    expect(rule('[data-modal-backdrop][data-animated][data-state="closed"] > [role] > *')).toMatch(/overlayShrinkOut var\(--dur-modal-out\) var\(--ease-out-quart\)/)
  })

  test('4 · the desktop sidebar collapses and expands instantly', () => {
    expect(src('components/layout/Sidebar.jsx')).not.toMatch(/transition-\[width\]/)
    expect(src('components/layout/AppLayout.jsx')).not.toMatch(/transition-\[margin\]/)
    expect(css).not.toMatch(/--dur-layout:/)
  })

  test('5 · a side panel slides in from 24px, 200ms easeOutQuart', () => {
    expect(theme('--dur-slide-in')).toBe('200ms')
    expect(css).toMatch(/@keyframes slideInRight \{\s*from \{ opacity: 0; transform: translateX\(24px\); \}/)
    expect(rule('.animate-slide-in-right')).toMatch(/slideInRight var\(--dur-slide-in\) var\(--ease-out-quart\)/)
  })

  test('6 · the inline card editor rises 4px on easeOutQuart, 120ms', () => {
    expect(theme('--dur-editor-in')).toBe('120ms')
    expect(rule('.animate-rise-in')).toMatch(/riseIn var\(--dur-editor-in\) var\(--ease-out-quart\)/)
  })

  test('both reduced-motion lists stop the tooltip', () => {
    const lists = css.split('animation: none !important')
    const guarded = lists.filter((chunk) => chunk.includes('.animate-tooltip-in, .animate-tooltip-out'))
    expect(guarded.length).toBe(2)
  })
})
