import { Check, X } from '@phosphor-icons/react'
import { cn } from '../../../utils/cn'
import Button from '../../ui/Button'
import Tooltip from '../../ui/Tooltip'

// The sandbox's 12 bar heights; each bar breathes on its own beat
// (.audio-bar, already in both reduced-motion lists: static when reduced).
const HEIGHTS = [6, 12, 18, 10, 16, 8, 14, 20, 11, 7, 15, 9]

/**
 * The bar while listening (or reviewing what was heard after the session
 * ended): a waveform, the live transcript (final words primary, interim
 * secondary), X to discard and Check to keep it.
 */
export default function VoiceInput({ live = true, transcript, interim, onCancel, onDone }) {
  const empty = !transcript && !interim
  return (
    <>
      <div className="flex-1 min-w-0 flex items-center gap-3 pl-1.5 min-h-7">
        <div className="flex items-center gap-0.5 h-5 shrink-0" aria-hidden="true">
          {HEIGHTS.map((h, i) => (
            <span
              key={i}
              className={cn('w-[3px] rounded-full bg-[var(--ink)]', live && 'audio-bar')}
              style={{ height: h, animationDuration: `${0.6 + (i % 5) * 0.13}s`, animationDelay: `${-i * 0.09}s` }}
            />
          ))}
        </div>
        <span className="min-w-0 text-prose text-[var(--text-primary)]">
          {empty && <span role="status" className="text-[var(--text-secondary)]">Listening…</span>}
          {transcript}
          {interim && <span aria-live="off" className="text-[var(--text-secondary)]">{transcript ? ' ' : ''}{interim}</span>}
        </span>
      </div>
      <Tooltip content="Cancel voice input">
        <Button variant="ghost" size="icon-sm" aria-label="Cancel voice input" onClick={onCancel} className="shrink-0">
          <X size={20} />
        </Button>
      </Tooltip>
      <Tooltip content="Use transcript">
        <Button size="icon-sm" aria-label="Use transcript" onClick={onDone} className="shrink-0">
          <Check size={20} />
        </Button>
      </Tooltip>
    </>
  )
}
