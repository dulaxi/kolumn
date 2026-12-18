// The board's side panels (BoardPanel, AgentSessionPanel) float over the
// board's right edge, from the board's top to 6px above the docked board
// composer (composer/BoardComposer, in flow under the board). The composer
// grows with its text, so BoardView publishes its block's live height on the
// board area as --composer-h. Until it lands, the fallbacks keep the panel's
// earlier fixed ends (bottom-26 / lg:bottom-28).
export const PANEL_SHELL =
  'absolute right-4 top-0 bottom-[calc(var(--composer-h,98px)+6px)] lg:bottom-[calc(var(--composer-h,106px)+6px)] ' +
  'z-30 w-[340px] max-w-[calc(100%-2rem)] rounded-xl ' +
  'bg-[var(--surface-popover)] shadow-[var(--overlay-ring),var(--shadow-overlay)]'

// The board panel's one header, for both of its states (the list and a
// chat peek): the 45px bar with a --border-subtle hairline, a 14px / 500
// title on the left and × in the same spot on the right.
export const PANEL_HEADER =
  'flex items-center gap-1 h-bar px-2 shrink-0 shadow-[inset_0_-1px_0_var(--border-subtle)]'
export const PANEL_TITLE = 'flex-1 min-w-0 truncate text-body font-medium text-[var(--text-primary)]'
