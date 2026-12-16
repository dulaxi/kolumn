import { describe, test, expect, vi, afterEach } from 'vitest'
import { resolveTheme, applyTheme, pickBootTheme } from '../utils/theme'
import { migrateSettingsState } from '../store/settingsStore'

afterEach(() => {
  document.documentElement.removeAttribute('data-theme')
  vi.restoreAllMocks()
})

function mockPrefersDark(matches) {
  vi.spyOn(window, 'matchMedia').mockImplementation(() => ({
    matches,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
}

describe('resolveTheme', () => {
  test('light and dark pass through', () => {
    expect(resolveTheme('light')).toBe('light')
    expect(resolveTheme('dark')).toBe('dark')
  })

  test('system resolves via prefers-color-scheme', () => {
    mockPrefersDark(true)
    expect(resolveTheme('system')).toBe('dark')
    mockPrefersDark(false)
    expect(resolveTheme('system')).toBe('light')
  })

  test('legacy/unknown values resolve to light', () => {
    expect(resolveTheme('default')).toBe('light')
    expect(resolveTheme(undefined)).toBe('light')
  })
})

describe('applyTheme', () => {
  test('sets the data-theme attribute to the resolved value', () => {
    applyTheme('dark')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    applyTheme('light')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
  })
})

describe('pickBootTheme', () => {
  test('app paths use the saved theme', () => {
    expect(pickBootTheme('/dashboard', 'dark')).toBe('dark')
    expect(pickBootTheme('/boards/abc', 'dark')).toBe('dark')
    expect(pickBootTheme('/settings', 'dark')).toBe('dark')
  })

  test('signed-in pages outside the app shell use the saved theme too', () => {
    // Onboarding, the plan picker and Pro checkout render outside AppLayout;
    // they used to be pinned light, so a dark-theme user got a light page.
    expect(pickBootTheme('/onboarding', 'dark', '?step=plan')).toBe('dark')
    expect(pickBootTheme('/onboarding', undefined, '?step=role')).toBe('system')
    expect(pickBootTheme('/plans', 'dark')).toBe('dark')
    expect(pickBootTheme('/upgrade/pro', 'dark')).toBe('dark')
    // dev-only sandbox that renders the same checkout page
    expect(pickBootTheme('/sandbox/upgrade-pro', 'dark')).toBe('dark')
  })

  test('onboarding pre-account steps boot light; plan onward boots themed', () => {
    // terms/details stay light like the landing page and auth card; a
    // missing or unknown ?step= renders terms, so it is light too.
    expect(pickBootTheme('/onboarding', 'dark')).toBe('light')
    expect(pickBootTheme('/onboarding', 'dark', '')).toBe('light')
    expect(pickBootTheme('/onboarding', 'dark', '?step=terms')).toBe('light')
    expect(pickBootTheme('/onboarding', 'dark', '?step=details')).toBe('light')
    expect(pickBootTheme('/onboarding', undefined, '?step=bogus')).toBe('light')
    for (const step of ['plan', 'upsell', 'disclaimer', 'name', 'role']) {
      expect(pickBootTheme('/onboarding', 'dark', `?step=${step}`)).toBe('dark')
    }
    // other themed paths ignore the query
    expect(pickBootTheme('/plans', 'dark', '?step=terms')).toBe('dark')
  })

  test('app paths fall back to system when nothing is saved', () => {
    expect(pickBootTheme('/dashboard', undefined)).toBe('system')
    expect(pickBootTheme('/boards/abc', undefined)).toBe('system')
    expect(pickBootTheme('/settings', undefined)).toBe('system')
  })

  test('public paths are pinned light regardless of saved theme', () => {
    expect(pickBootTheme('/', 'dark')).toBe('light')
    expect(pickBootTheme('/update-password', 'dark')).toBe('light')
    expect(pickBootTheme('/sandbox/landing-board', 'dark')).toBe('light')
  })
})

describe('migrateSettingsState', () => {
  test("maps persisted 'default' theme to 'light'", () => {
    expect(migrateSettingsState({ theme: 'default', font: 'mona-sans' })).toEqual({
      theme: 'light',
      font: 'mona-sans',
    })
  })

  test('leaves other themes untouched', () => {
    expect(migrateSettingsState({ theme: 'dark' }).theme).toBe('dark')
    expect(migrateSettingsState({ theme: 'system' }).theme).toBe('system')
  })

  test('tolerates missing state', () => {
    expect(migrateSettingsState(undefined)).toEqual(undefined)
  })

  test("rewrites a persisted 'sf-mono' font to JetBrains Mono", () => {
    // SF Mono was a macOS-only system font and is gone. Left as-is, nothing
    // matches it: the card falls back to Inter without being asked, and the
    // Settings font control finds no option to anchor its thumb to, so the
    // row shows no selection at all.
    expect(migrateSettingsState({ font: 'sf-mono' }).font).toBe('jetbrains-mono')
  })

  test('leaves other fonts untouched', () => {
    expect(migrateSettingsState({ font: 'mona-sans' }).font).toBe('mona-sans')
    expect(migrateSettingsState({ font: 'jetbrains-mono' }).font).toBe('jetbrains-mono')
  })

  test('applies both migrations at once', () => {
    // Migrations are cumulative: zustand calls this once with whatever version
    // was stored, so someone who last opened the app before either change gets
    // both fixes in a single pass.
    expect(migrateSettingsState({ theme: 'default', font: 'sf-mono' })).toEqual({
      theme: 'light',
      font: 'jetbrains-mono',
    })
  })

  test('does not mutate the persisted object it is handed', () => {
    const stored = { theme: 'default', font: 'sf-mono' }
    migrateSettingsState(stored)
    expect(stored).toEqual({ theme: 'default', font: 'sf-mono' })
  })
})

describe('boot theme covers every app-shell route', () => {
  test('themes each route App.jsx mounts inside AppLayout', async () => {
    const { readFileSync } = await import('node:fs')
    const src = readFileSync('src/App.jsx', 'utf8')
    const block = src.slice(src.indexOf('<AppLayout />'), src.indexOf('<Route path="*"'))
    const paths = [...block.matchAll(/<Route path="([a-z]+)/g)].map((m) => m[1])
    expect(paths.length).toBeGreaterThan(5)
    for (const p of new Set(paths)) {
      expect(pickBootTheme(`/${p}`, 'dark'), `/${p}`).toBe('dark')
    }
  })
})
