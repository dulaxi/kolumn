// One look for every chat-style input (dashboard, chat page, board
// composer open and closed), so they cannot drift apart again. claude.ai's
// composer, measured 2026-12-09: 14px corners, a 1px hairline ring and a
// soft shadow (--chat-input-shadow), with no change on hover or focus — the
// caret is the focus cue. A state change here once made the chat page (which
// autofocuses) look darker than the dashboard's identical box.
export const COMPOSER_SHELL =
  'flex flex-col bg-[var(--surface-card)] rounded-menu shadow-[var(--chat-input-shadow)]'

// The collapsed board bar wears the same shell, so it reads as the composer
// folded up rather than a separate control.
export const COMPOSER_BAR =
  'rounded-menu bg-[var(--surface-card)] shadow-[var(--chat-input-shadow)]'

// 15px on claude.ai's 21px line. Placeholder at claude.ai's 54% ink
// (--text-faint; pick 31, 2026-12-10).
export const COMPOSER_TEXT =
  'w-full resize-none bg-transparent text-prose leading-[21px] text-[var(--text-primary)] placeholder:text-[var(--text-faint)] focus:outline-none min-h-[1.5rem] max-h-96 pl-1.5 pt-1'

// The composer's tool looks. Blue = a command Kolumn understood (the link and
// focus hue); the neutral fill is a blank you can still change.
// The command chip and the form's blanks share one face (owner, option C,
// 2026-12-12; the chip was a 24px box of 13px mono, the blanks 24px / 14px):
// 15px sans on a 19px line (text-composer) + 2px below = 21px, the field's
// own line, with the text 1px high so lowercase words like "/group" sit
// optically centred. 6px sides, 6px corners.
const CHIP_FACE = 'px-1.5 pb-0.5 rounded-md text-composer inline-flex items-center'
export const CMD_TOKEN =
  `${CHIP_FACE} bg-[var(--label-blue-bg)] text-[var(--text-accent)]`
// A blank in the command form (`/group Label ⌄`): the chip's face, neutral.
export const BLANK_TOKEN =
  `${CHIP_FACE} gap-1 bg-[var(--fill-secondary)] text-[var(--text-primary)]`
// A neutral context chip (a file, the "+N" overflow): CARD_TOKEN's 24px row.
export const PLAIN_TOKEN =
  'h-6 px-1.5 rounded-md bg-[var(--fill-secondary)] text-[var(--text-primary)] text-body inline-flex items-center gap-1'
// A panel that hangs above the bar (the slash and @ lists): a floating menu,
// so it wears Menu's surface (DESIGN.md §4 floating surfaces), not the
// composer's shell.
export const PANEL = 'rounded-menu bg-[var(--surface-popover)] shadow-[var(--overlay-ring),var(--shadow-overlay)]'

// The bar's dnd-kit droppable: a card dropped on it joins the request as
// context and never moves.
export const COMPOSER_DROP = 'composer-drop'
// A card or file the bar is asking about.
export const CARD_TOKEN =
  'h-6 pl-1.5 pr-1 rounded-md bg-[var(--color-mauve-cream)] text-[var(--text-primary)] text-body inline-flex items-center gap-1'
