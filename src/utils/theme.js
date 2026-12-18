import { isPreAccountStep } from '../lib/onboardingSteps'

// Theme resolution for the 'system' | 'light' | 'dark' setting.
// 'system' follows the OS via prefers-color-scheme; anything unrecognized
// (including the legacy persisted 'default') resolves to light.

export function resolveTheme(theme) {
  if (theme === 'dark' || theme === 'light') return theme
  if (theme === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return 'light'
}

export function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', resolveTheme(theme))
  // Browser chrome (mobile address bar, iOS overscroll) follows the page
  // colour too, or a dark app sits under a cream bar.
  const meta = document.querySelector('meta[name="theme-color"]')
  const page = getComputedStyle(document.documentElement).getPropertyValue('--surface-page').trim()
  if (meta && page) meta.setAttribute('content', page)
}

// Boot-time theme pick: public/marketing routes are pinned light (their CSS
// is not dark-ready); the app shell routes and the signed-in focused pages
// outside it (onboarding from the plan step, plan picker, Pro checkout) are
// themed. useAppTheme owns theming after mount — this only covers the
// pre-paint of a hard load.
// The dev-only /sandbox/upgrade-pro renders UpgradeProPage too, so it boots
// themed like /upgrade/pro (otherwise it painted light, then dark).
const APP_PATH = /^\/(dashboard|boards|threads|projects|agents|chat|build|workspace|settings|onboarding|plans|upgrade|sandbox\/upgrade-pro)(\/|$)/

// /onboarding is themed only from the plan step on: the pre-account steps
// (terms, details — also a missing/unknown ?step=) stay light, so `search`
// is needed to tell them apart.
export function pickBootTheme(pathname, savedTheme, search = '') {
  if (!APP_PATH.test(pathname)) return 'light'
  if (/^\/onboarding(\/|$)/.test(pathname) && isPreAccountStep(new URLSearchParams(search).get('step'))) {
    return 'light'
  }
  return savedTheme || 'system'
}
