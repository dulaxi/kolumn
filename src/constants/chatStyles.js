// The chat thread's two voices, shared by the real chat (ChatMessage) and
// every marketing mock of it (Solution pages' canvas, Features → Chat "Try
// it") so a sent message looks the same everywhere (2026-12-09).
//
// USER_BUBBLE — a sent message: right-aligned by its row, mauve-wash fill,
// 18px corners (rounded-bubble) with a 6px bottom-right tail, 15px primary text.
export const USER_BUBBLE =
  'max-w-[75%] px-3.5 py-2.5 rounded-bubble rounded-br-md text-prose leading-relaxed text-[var(--text-primary)] bg-[var(--color-mauve-wash)]'

// ASSISTANT_TEXT — a reply: no bubble, 16px secondary text in the logo face
// (style object, because the face is a font-family var, not a class).
export const ASSISTANT_TEXT = 'text-reading leading-[1.7] text-[var(--text-secondary)]'
// The board panel's chat peek: the same reply voice at body size.
export const ASSISTANT_TEXT_COMPACT = ASSISTANT_TEXT.replace('text-reading', 'text-body')
export const ASSISTANT_FONT = { fontFamily: 'var(--font-logo)', fontWeight: 400 }
