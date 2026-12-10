// JS mirrors of the CSS motion-duration tokens in src/index.css @theme.
// Deferred-unmount timers need these synchronously (CSS custom properties
// aren't readable before mount without a getComputedStyle round-trip).
// Keep in sync with the tokens:
//   --dur-overlay-out ↔ OVERLAY_EXIT_MS
//   --dur-modal-out   ↔ MODAL_EXIT_MS
//   --dur-sheet-out   ↔ SHEET_EXIT_MS
//   --dur-skeleton-wait ↔ SKELETON_WAIT_MS
export const OVERLAY_EXIT_MS = 120
export const MODAL_EXIT_MS = 150
export const SHEET_EXIT_MS = 200
export const SKELETON_WAIT_MS = 500

// Timers with no CSS twin (Task 6b, 2026-12-10).
//   SUBMENU_HOVER_MS — how long the pointer rests on (or leaves) a Menu.Sub
//     row before its submenu opens (or closes). Matches --dur-overlay-in so
//     a diagonal move toward the submenu doesn't flicker it shut.
//   COPY_FEEDBACK_MS — how long a copy button shows its Check after a copy.
export const SUBMENU_HOVER_MS = 150
export const COPY_FEEDBACK_MS = 1500
