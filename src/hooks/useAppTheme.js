import { useLayoutEffect } from 'react'
import { useSettingsStore } from '../store/settingsStore'
import { applyTheme } from '../utils/theme'

// Themes the page with the user's setting ('system' | 'light' | 'dark') while
// the calling surface is mounted, following OS changes live under 'system'.
//
// AppLayout calls it, and so does every signed-in surface that renders
// OUTSIDE AppLayout — onboarding, /plans, /upgrade/pro. Keep pickBootTheme's
// APP_PATH in step with the callers.
//
// It does NOT reset to light on unmount: that painted a light frame (the
// Suspense shell) when moving between two themed pages, e.g. Billing →
// /plans. Public pages own their light theme instead (usePublicTheme.js), so
// the theme is always set by whatever mounts, never by what leaves.
// useLayoutEffect so the theme lands before the first paint.
export function useAppTheme() {
  const theme = useSettingsStore((s) => s.theme)

  useLayoutEffect(() => {
    applyTheme(theme)
    if (theme !== 'system') return
    const mql = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyTheme('system')
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [theme])
}
