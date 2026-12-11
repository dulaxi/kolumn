// Marketing nav breakpoints (claude.com's, DESIGN.md §9, 2026-12-07). CSS
// owns them as Tailwind breakpoints in index.css's @theme
// (--breakpoint-nav-tablet / --breakpoint-nav-desktop → the nav-tablet: /
// nav-desktop: variants, and @variant nav-desktop for --mk-nav-h); JS can't
// read a media-query value from CSS, so the numbers are mirrored here and
// pinned equal by src/__tests__/breakpoints.test.js.
export const NAV_TABLET_PX = 834 // ≥: the auth buttons stay in the bar; the menu is a 480px side sheet
export const NAV_DESKTOP_PX = 1104 // ≥: the full desktop bar with inline links

export const NAV_DESKTOP_QUERY = `(min-width: ${NAV_DESKTOP_PX}px)`
