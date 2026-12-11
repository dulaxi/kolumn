import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
// JetBrains Mono is the app's only mono face (--font-mono): toasts, badges,
// IDs, counters and the optional card font. Bundled at 400/500/600 so it
// renders identically on every platform.
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
import '@fontsource/jetbrains-mono/600.css'
// Phosphor icon font — powers DynamicIcon's "ph" + "ph-ICONNAME" classes for
// DB-stored icon names (regular + fill weights; fill = active sidebar board).
// Self-hosted via the npm package for the same reason as the Fontshare faces
// in fonts.css: the old jsDelivr <link>s left icons invisible on cold caches
// whenever the CDN was slow. Vite bundles the CSS and serves the woff2 from
// our own origin as hashed, immutable-cacheable assets.
import '@phosphor-icons/web/regular'
import '@phosphor-icons/web/fill'
import './fonts.css'
import './index.css'
import App from './App.jsx'
import { useAuthStore } from './store/authStore'
import { applyTheme, pickBootTheme } from './utils/theme'
import { applyMotion } from './utils/motion'
import { initObservability } from './lib/observability'
import { env } from './lib/env'

// Error reporting + product analytics. Both vendor SDKs load lazily inside
// the facade and swallow their own failures, so a content blocker refusing
// them costs telemetry and nothing else. Never import a telemetry SDK
// statically here: ES modules fail atomically, so one blocked request would
// stop this file executing and leave the user a blank page.
initObservability(env)

// Global error handlers — catch unhandled errors and rejections
window.addEventListener('error', (event) => {
  console.error('[Kolumn] Unhandled error:', event.error || event.message)
})

window.addEventListener('unhandledrejection', (event) => {
  console.error('[Kolumn] Unhandled promise rejection:', event.reason)
})

// Register service worker for PWA (production only). In dev, actively
// unregister any stale SW left over from a prior prod/preview run on this
// origin — otherwise it intercepts and caches Vite module requests, serving
// stale/404'd module URLs (e.g. a file that was renamed or moved).
if ('serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    })
  } else {
    navigator.serviceWorker.getRegistrations()
      .then((regs) => regs.forEach((r) => r.unregister()))
      .catch(() => {})
  }
}

// Apply persisted theme before first paint to avoid flash. Runs before the
// zustand persist migration, so resolveTheme's legacy-'default'→light
// fallback covers un-migrated values. Public/marketing routes are pinned
// light (their CSS is not dark-ready); the app shell and the signed-in pages
// outside it (onboarding from the plan step, /plans, /upgrade) are themed —
// see pickBootTheme.
// After mount, the page that mounts owns the theme (useAppTheme /
// usePublicTheme).
const savedSettings = JSON.parse(localStorage.getItem('kolumn-settings') || '{}')?.state
applyTheme(pickBootTheme(window.location.pathname, savedSettings?.theme, window.location.search))
// Motion applies on every route — reduced motion is welcome on marketing
// pages too, unlike the dark theme (whose CSS is app-shell-only).
applyMotion(savedSettings?.motion)

// Initialize auth before rendering
useAuthStore.getState().initialize()

const rootEl = document.getElementById('root')
const app = (
  <StrictMode>
    <App />
  </StrictMode>
)
// Prerendered marketing pages ship their markup in #root — hydrate it so the
// static HTML becomes interactive without a blank-then-paint. Everything else
// (app shell, landing) mounts fresh.
if (document.documentElement.hasAttribute('data-prerendered') && rootEl.hasChildNodes()) {
  hydrateRoot(rootEl, app, {
    onRecoverableError(error) {
      console.warn('[hydrate] recovered', error)
    },
  })
} else {
  createRoot(rootEl).render(app)
}
