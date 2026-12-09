// ← / → change the ⌘K scope tab, as on claude.ai — but only when the caret
// is already at that edge of the query, so they still move the caret in text.
export function scopeStep(key, { value, selectionStart, selectionEnd }) {
  if (selectionStart !== selectionEnd) return 0
  if (key === 'ArrowLeft' && selectionStart === 0) return -1
  if (key === 'ArrowRight' && selectionEnd === value.length) return 1
  return 0
}
