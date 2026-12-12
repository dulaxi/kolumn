import { useId } from 'react'
import { applyEdit } from '../../../lib/composerEntities'
import { findTools } from '../../../lib/composerTools'

/**
 * The smart hint's config for BarField (or null): shown on a quiet, empty bar
 * only, its command picks that command into the bar. `id` is what the field's
 * aria-describedby points at.
 */
export function useBarHint({ ctx, userTools, pick, quiet }) {
  const id = useId()
  const tool = ctx.hint.cmd && findTools('', userTools).find((t) => t.cmd === ctx.hint.cmd)
  const show = Boolean(tool && quiet && !ctx.chips.length && !ctx.dropLook)
  return show ? { id, cmd: ctx.hint.cmd, text: ctx.hint.text, onPick: () => pick(tool, false) } : null
}

// ✓ on the voice row: what was heard goes in the bar, after any text there.
export function keepTranscript({ voice, text, entities, setBar, focusBar }) {
  const heard = [voice.transcript, voice.interim].map((p) => p.trim()).filter(Boolean).join(' ')
  voice.stop()
  if (heard) {
    const next = text.trim() ? `${text.replace(/\s+$/, '')} ${heard}` : heard
    setBar(next, applyEdit(text, next, entities))
  }
  focusBar()
}
