// JS mirrors of the CSS motion-duration tokens in src/index.css @theme.
// Deferred-unmount timers need these synchronously (CSS custom properties
// aren't readable before mount without a getComputedStyle round-trip).
// Keep in sync with the tokens:
//   --dur-overlay-out ↔ OVERLAY_EXIT_MS
//   --dur-modal-out   ↔ MODAL_EXIT_MS
//   --dur-sheet-out   ↔ SHEET_EXIT_MS
//   --dur-skeleton-wait ↔ SKELETON_WAIT_MS
//   --dur-drawer      ↔ DRAWER_MS (the board composer sliding away: the dock
//     leaves the layout only once the slide has finished)
//   --dur-expand      ↔ EXPAND_MS, --ease-decelerate ↔ EASE_DECELERATE
//     (the chat page's grow out of the board panel, and the panel's shrink
//     back, are motion-JS FLIPs: they need the pair as numbers)
//   --ease-enter ↔ EASE_ENTER (the landing hero storyboard's decelerating-in
//     reveals, which are motion-JS transitions)
export const OVERLAY_EXIT_MS = 120
export const MODAL_EXIT_MS = 200
export const SHEET_EXIT_MS = 200
export const DRAWER_MS = 300
export const SKELETON_WAIT_MS = 500
export const EXPAND_MS = 300
export const EASE_DECELERATE = [0, 0, 0.2, 1]
export const EASE_ENTER = [0.16, 1, 0.3, 1]

// Timers with no CSS twin (Task 6b, 2026-12-10).
//   SUBMENU_HOVER_MS — how long the pointer rests on (or leaves) a Menu.Sub
//     row before its submenu opens (or closes), so a diagonal move toward
//     the submenu doesn't flicker it shut. (It once matched --dur-overlay-in;
//     menus stopped animating on 2026-12-14, the hover intent stayed 150.)
//   COPY_FEEDBACK_MS — how long a copy button shows its Check after a copy.
export const SUBMENU_HOVER_MS = 150
export const COPY_FEEDBACK_MS = 1500
