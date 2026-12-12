import { deleteBackward } from '../../../lib/composerEntities'

/**
 * The bar's keyboard: the @ list and the slash list first, then Escape
 * putting away an answer (`dismiss`, true when it did), Backspace removing a whole
 * token, Enter sending (⌘/Ctrl flips card ↔ ask), ↑ on an empty bar opening
 * the recent list.
 */
export default function makeComposerKeyHandler({ text, entities, running, hasRecent, setBar, slashKeys, mentionKeys, submit, openRecent, dismiss }) {
  return (e) => {
    // Enter that confirms an IME composition (Japanese, Chinese…) is the
    // input method's, not a send.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return
    if (mentionKeys?.(e)) return
    if (slashKeys(e)) return
    if (e.key === 'Escape' && dismiss?.()) {
      e.preventDefault()
      return
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit(e.metaKey || e.ctrlKey)
    } else if (e.key === 'Backspace' && !e.altKey && !e.metaKey && !e.ctrlKey && !running) {
      const { selectionStart: from, selectionEnd: to } = e.target
      const cut = from === to ? deleteBackward(text, entities, from) : null
      if (cut) {
        e.preventDefault()
        setBar(cut.text, cut.entities, cut.caret)
      }
    } else if (e.key === 'ArrowUp' && !text && hasRecent && !running) {
      e.preventDefault()
      openRecent()
    }
  }
}
