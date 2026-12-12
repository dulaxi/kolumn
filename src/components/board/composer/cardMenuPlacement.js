// The card menu is 260px wide and opens right of the pointer; near the right
// edge it slides left so it stays 6px inside the viewport (Popover's portal
// path flips it above the pointer near the bottom).
export const CARD_MENU_W = 260
const EDGE = 6

export const clampMenuX = (x, viewportWidth, width = CARD_MENU_W, margin = EDGE) =>
  Math.max(margin, Math.min(x, viewportWidth - width - margin))
