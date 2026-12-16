// Shared toolbar/header button styling — filled secondary (no border), subtle
// field shadow, primary text. Used by the board toolbar (BoardSelector,
// FilterPill) and the Chat/Builder page headers so every
// secondary header control reads identically. Compose:
//   `${TOOLBAR_BTN} ${TOOLBAR_BTN_FILL}`          → text button
//   `${TOOLBAR_ICON_BTN} ${TOOLBAR_BTN_FILL}`     → icon-only square
// Active/state variants swap the fill (e.g. color-mauve-cream) in place of
// TOOLBAR_BTN_FILL.

// claude.ai list-page controls (Projects/Recents, measured 2026-12-07): every
// header control is 28px tall, 8px radius, 14px / weight 450, and nothing
// carries a shadow. Icon buttons are bare (fill on hover only) with 20px
// glyphs, 4px apart; the one labelled secondary keeps a soft fill.
// Shape only — pair with a fill class.
const SHAPE =
  'rounded-lg transition-colors duration-[var(--dur-hover)] ease-hover cursor-pointer active:scale-[0.995]'

export const TOOLBAR_BTN = `flex items-center gap-1.5 h-control px-2.5 text-body font-[450] ${SHAPE}`
export const TOOLBAR_ICON_BTN = `relative flex items-center justify-center size-control ${SHAPE}`
export const TOOLBAR_BTN_FILL =
  'bg-[var(--fill-secondary)] text-[var(--text-primary)] hover:bg-[var(--fill-secondary-hover)]'
// An idle icon button is bare at every size (claude.ai's 28px icons); an
// active one swaps in its mauve-cream state fill instead.
export const TOOLBAR_ICON_FILL =
  'bg-transparent text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)]'
// Ghost icon button — sits on the toolbar's own background with no fill and no
// shadow, and picks up the same hover fill the filled buttons use. For icon
// controls that sit beside a filled button without competing with it (the
// board actions ⋮ next to Share). Complete on its own: do NOT pair it with
// TOOLBAR_BTN_FILL, and note it deliberately does not use SHAPE, whose shadow
// is what makes an unfilled button look like it is floating on nothing.
export const TOOLBAR_ICON_BTN_GHOST =
  'relative flex items-center justify-center size-control rounded-lg transition-colors duration-[var(--dur-hover)] ease-hover ' +
  'cursor-pointer active:scale-[0.995] text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)]'

// Primary (ink/black) fill — same shape as TOOLBAR_BTN, inverted colours. For
// the New chat / New build CTAs so they share the toolbar button behaviour.
export const TOOLBAR_BTN_FILL_PRIMARY =
  'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] hover:bg-[var(--btn-primary-hover)] transition-[color,background-color,box-shadow] duration-[var(--dur-hover)] ease-hover'

// Card-scale chip (decided 2026-12-07, /sandbox/card-face): the card
// dialog's 28px property chip shrunk to sit on a board card — 20px tall,
// 6px radius, soft fill, 12px / 450. Any hue (overdue, done) goes on the
// 14px icon, never the chip. Used by CardVisual and InlineCardEditor.
export const CARD_CHIP =
  'inline-flex items-center gap-1 h-5 px-1.5 rounded-md bg-[var(--fill-secondary)] text-caption font-[450] text-[var(--text-secondary)]'

// Icon buttons outside the toolbar (button audit, decided 2026-12-07,
// /sandbox/button-audit — every value measured on claude.ai). Pair with a
// 20px icon unless noted.
//   ICON_BTN        — dialog close (X), standalone actions: 28px, 8px radius,
//                     bare, primary ink. claude.ai's Search-dialog close.
//   ROW_ICON_BTN    — actions inside a content row or header (column + / ⋯,
//                     member remove, archived restore): same 28px box, quieter
//                     secondary ink until hover. claude.ai's Recents row ⋯.
//   SIDEBAR_ICON_BTN — buttons inside a sidebar row: 24px, 6px radius, 16px
//                     icon (our sidebar's icon size). claude.ai's sidebar row ⋯.
// Never size an icon button by padding (p-1) — the icon would set its size.
// Keyboard focus: the same flush ring as Button (DESIGN.md §5) — a 1px
// --border-focus outline on the edge plus --focus-halo. An outline survives
// forced-colors mode.
const FOCUS_OUTLINE =
  'focus-visible:outline-1 focus-visible:outline-offset-0 focus-visible:outline-[var(--border-focus)] focus-visible:shadow-[var(--focus-halo)]'
// The same ring, drawn by a row on its own edge while its open button
// (marked `data-row-open`, and `outline-none` itself) has keyboard focus.
// For rows that hold other buttons and so can't be one button themselves
// (a sidebar board row, a sidebar section heading).
export const ROW_OPEN_RING =
  'has-[[data-row-open]:focus-visible]:outline-1 has-[[data-row-open]:focus-visible]:outline-offset-0 ' +
  'has-[[data-row-open]:focus-visible]:outline-[var(--border-focus)] has-[[data-row-open]:focus-visible]:shadow-[var(--focus-halo)]'
// Hover-revealed controls (a row's delete, a chip's remove): hidden until the
// row is hovered or the control has keyboard focus — and always shown where
// the pointer is a finger, which can't hover (owner, 2026-12-12; audit
// DB1/DB2/DS1). TOUCH_SHOW alone is for reveals keyed to a named group.
// Both carry the hover timing (--dur-hover), so callers add no transition.
export const TOUCH_SHOW = '[@media(pointer:coarse)]:opacity-100'
const REVEAL_MOTION = 'transition-opacity duration-[var(--dur-hover)] ease-hover'
export const HOVER_REVEAL = `opacity-0 group-hover:opacity-100 focus-visible:opacity-100 ${TOUCH_SHOW} ${REVEAL_MOTION}`
export const NAMED_REVEAL_MOTION = REVEAL_MOTION
export const ICON_BTN = `${TOOLBAR_ICON_BTN} ${TOOLBAR_ICON_FILL} ${FOCUS_OUTLINE}`
export const ROW_ICON_BTN =
  `${TOOLBAR_ICON_BTN} bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)] ${FOCUS_OUTLINE}`
export const SIDEBAR_ICON_BTN =
  'relative flex items-center justify-center size-control-xs shrink-0 rounded-md cursor-pointer transition-colors duration-[var(--dur-hover)] ease-hover ' +
  'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)]'

// One sidebar page row (nav links, the workspace switcher): 32px, 8px radius,
// 14px / 450, hover on --dur-hover. `touch-row` grows it to 44px / 15px on a
// phone with a finger (index.css). Pair with SIDEBAR_ROW_ACTIVE or
// SIDEBAR_ROW_REST; selected is mauve-cream, never a hover colour.
export const SIDEBAR_ROW =
  'touch-row flex w-full items-center h-8 rounded-lg text-body font-[450] transition-colors duration-[var(--dur-hover)] ease-hover overflow-hidden'
// The same row for the lists under the section headings (pinned projects,
// boards): 400, a step below the page rows so pages read first (claude.ai's
// lists; owner, 2026-12-14).
export const SIDEBAR_LIST_ROW = SIDEBAR_ROW.replace('font-[450]', 'font-normal')
export const SIDEBAR_ROW_ACTIVE = 'bg-[var(--color-mauve-cream)] text-[var(--text-primary)]'
export const SIDEBAR_ROW_REST =
  'text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)] active:bg-[var(--fill-ghost-hover)]'
