// The card menu is 288px wide (DESIGN.md's popover width; at 260px "Remove
// from selection" truncated beside its "Ctrl click" hint, audit W2) and opens
// right of the pointer; near the right edge it slides left so it stays 6px
// inside the viewport (Popover's portal path flips it above the pointer near
// the bottom). Keep CardContextMenu's w-[288px] in step.
export const CARD_MENU_W = 288
const EDGE = 6

export const clampMenuX = (x, viewportWidth, width = CARD_MENU_W, margin = EDGE) =>
  Math.max(margin, Math.min(x, viewportWidth - width - margin))
