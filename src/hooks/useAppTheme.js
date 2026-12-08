import { useEffect } from 'react'
import { useSettingsStore } from '../store/settingsStore'
import { applyTheme } from '../utils/theme'

// Themes the page with the user's setting ('system' | 'light' | 'dark') while
// the calling surface is mounted, following OS changes live under 'system'.
// On unmount it restores light, because public/marketing pages are pinned
// light (their CSS is not dark-ready).
//
// AppLayout calls it, and so does every signed-in surface that renders
// OUTSIDE AppLayout — onboarding, /plans, /upgrade/pro. Those used to have
// no theme owner at all: the boot pick pinned them light and AppLayout's
// unmount reset light, so a dark-theme user got a light onboarding.
// Keep pickBootTheme's APP_PATH in step with the callers.
export function useAppTheme() {
  const theme = useSettingsStore((s) => s.theme)

  useEffect(() => {
    applyTheme(theme)
    if (theme !== 'system') return
    const mql = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyTheme('system')
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [theme])

  useEffect(() => () => applyTheme('light'), [])
}
