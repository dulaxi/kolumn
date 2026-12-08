import { useLayoutEffect } from 'react'
import { applyTheme } from '../utils/theme'

// Kept apart from useAppTheme (which reads the settings store) so the
// marketing prerender graph only pulls in utils/theme.
// Public pages (landing, marketing, auth, 404) are pinned light — their CSS
// is not dark-ready. Each one applies light itself on mount, before paint,
// so it is light however you arrived: a hard load the boot pick themed (a
// signed-out /plans redirecting to /), or a client navigation from a
// themed page.
export function usePublicTheme() {
  useLayoutEffect(() => {
    applyTheme('light')
  }, [])
}
