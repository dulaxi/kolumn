import { describe, test, expect, vi, afterEach, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useAppTheme } from '../hooks/useAppTheme'
import { usePublicTheme } from '../hooks/usePublicTheme'
import { useSettingsStore } from '../store/settingsStore'

const theme = () => document.documentElement.getAttribute('data-theme')

// A controllable prefers-color-scheme: tests flip `matches` and fire the
// listener the hook registered.
let mql
function installMatchMedia(prefersDark) {
  mql = {
    matches: prefersDark,
    listeners: new Set(),
    addEventListener: vi.fn((_, fn) => mql.listeners.add(fn)),
    removeEventListener: vi.fn((_, fn) => mql.listeners.delete(fn)),
  }
  vi.spyOn(window, 'matchMedia').mockImplementation(() => mql)
}
function osChangesTo(dark) {
  mql.matches = dark
  mql.listeners.forEach((fn) => fn())
}

beforeEach(() => installMatchMedia(false))
afterEach(() => {
  document.documentElement.removeAttribute('data-theme')
  act(() => useSettingsStore.setState({ theme: 'system' }))
  vi.restoreAllMocks()
})

describe('useAppTheme', () => {
  test('applies the stored theme on mount', () => {
    useSettingsStore.setState({ theme: 'dark' })
    renderHook(() => useAppTheme())
    expect(theme()).toBe('dark')
  })

  test('re-applies when the stored theme changes', () => {
    useSettingsStore.setState({ theme: 'dark' })
    renderHook(() => useAppTheme())
    act(() => useSettingsStore.setState({ theme: 'light' }))
    expect(theme()).toBe('light')
  })

  test("follows matchMedia live under 'system', and stops listening otherwise", () => {
    useSettingsStore.setState({ theme: 'system' })
    renderHook(() => useAppTheme())
    expect(theme()).toBe('light')
    act(() => osChangesTo(true))
    expect(theme()).toBe('dark')
    act(() => osChangesTo(false))
    expect(theme()).toBe('light')

    act(() => useSettingsStore.setState({ theme: 'dark' }))
    expect(mql.listeners.size).toBe(0)
    act(() => osChangesTo(false))
    expect(theme()).toBe('dark')
  })

  test('light: true pins light, and switching it off applies the setting (onboarding steps)', () => {
    // Onboarding: terms/details are pinned light, the plan step onward
    // follows the setting. The switch must not need a remount.
    useSettingsStore.setState({ theme: 'dark' })
    const { rerender } = renderHook(({ light }) => useAppTheme({ light }), {
      initialProps: { light: true },
    })
    expect(theme()).toBe('light')
    rerender({ light: false })
    expect(theme()).toBe('dark')
  })

  test("light: true under 'system' ignores the OS and does not listen", () => {
    installMatchMedia(true)
    useSettingsStore.setState({ theme: 'system' })
    const { rerender } = renderHook(({ light }) => useAppTheme({ light }), {
      initialProps: { light: true },
    })
    expect(theme()).toBe('light')
    expect(mql.listeners.size).toBe(0)
    rerender({ light: false })
    expect(theme()).toBe('dark')
    expect(mql.listeners.size).toBe(1)
  })

  test('unmount leaves the theme alone (no reset to light)', () => {
    // Resetting on unmount painted a light frame between two dark pages
    // (e.g. Billing → /plans). The page that mounts owns the theme now.
    useSettingsStore.setState({ theme: 'dark' })
    const { unmount } = renderHook(() => useAppTheme())
    unmount()
    expect(theme()).toBe('dark')
  })
})

describe('usePublicTheme', () => {
  test('pins light on mount, whatever was there before', () => {
    document.documentElement.setAttribute('data-theme', 'dark')
    renderHook(() => usePublicTheme())
    expect(theme()).toBe('light')
  })
})
