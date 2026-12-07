import { useState, useEffect } from 'react'

export function useMediaQuery(query) {
  // No window during the marketing prerender (Node) — Popover calls this on
  // every render, so SSR must get a plain `false` instead of a throw.
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' && !!window.matchMedia?.(query).matches)

  useEffect(() => {
    const mql = window.matchMedia(query)
    const handler = (e) => setMatches(e.matches)
    mql.addEventListener('change', handler)
    return () => mql.removeEventListener('change', handler)
  }, [query])

  return matches
}

export function useIsMobile() {
  return !useMediaQuery('(min-width: 640px)')
}

export function useIsTablet() {
  const aboveMobile = useMediaQuery('(min-width: 640px)')
  const belowDesktop = !useMediaQuery(DOCKED_QUERY)
  return aboveMobile && belowDesktop
}

// "Desktop" here means "the sidebar is docked". claude.ai docks it from
// 701px up (measured 2026-12-07), so a tablet gets the desktop layout;
// at 700 and below the sidebar is a drawer behind a 48px top bar.
export const DOCKED_QUERY = '(min-width: 701px)'

export function useIsDesktop() {
  return useMediaQuery(DOCKED_QUERY)
}

// Phone + finger: the case where claude.ai swaps to touch sizing (44px
// sidebar rows) and turns menus into bottom sheets. Width alone isn't
// enough — a narrow desktop window keeps the compact, anchored versions.
export const TOUCH_PHONE_QUERY = '(pointer: coarse) and (max-width: 639px)'

export function useIsTouchPhone() {
  return useMediaQuery(TOUCH_PHONE_QUERY)
}
