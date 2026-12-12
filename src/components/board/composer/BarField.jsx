import { Microphone } from '@phosphor-icons/react'
import { CMD_TOKEN } from '../../../constants/composer'
import { cn } from '../../../utils/cn'
import Button from '../../ui/Button'
import Tooltip from '../../ui/Tooltip'
import VoiceInput from './VoiceInput'

/**
 * The bar's middle and right end: the voice row while listening or reviewing
 * a transcript, otherwise the field (children) with the smart hint laid over
 * it when `hint` is set ({ id, cmd, text, onPick }), then `trailing`.
 */
export default function BarField({ voice, onKeep, hint, fieldClass, trailing, children }) {
  if (voice.listening || voice.ended) {
    return (
      <VoiceInput
        live={voice.listening}
        transcript={voice.transcript}
        interim={voice.interim}
        onCancel={voice.cancel}
        onDone={onKeep}
      />
    )
  }
  return (
    <>
      <div className="relative flex-1 min-w-0">
        {hint && (
          <div id={hint.id} className={cn(fieldClass, 'absolute inset-0 overflow-hidden pointer-events-none truncate text-[var(--text-secondary)]')}>
            Ask Kolumn anything, or try{' '}
            <button type="button" className={cn(CMD_TOKEN, 'pointer-events-auto cursor-pointer underline-offset-2 hover:underline active:underline active:bg-[var(--label-blue-bg-active)]')} onClick={hint.onPick}>
              {hint.cmd}
            </button>
            {' · '}{hint.text}
          </div>
        )}
        {children}
      </div>
      {trailing}
    </>
  )
}

// The mic that starts a voice session; absent when the browser has no speech API.
export function VoiceButton({ voice, disabled }) {
  if (!voice.supported) return null
  return (
    <Tooltip content="Voice input">
      <Button variant="ghost" size="icon-xs" aria-label="Voice input" disabled={disabled || voice.listening} onClick={voice.start}>
        <Microphone size={16} />
      </Button>
    </Tooltip>
  )
}
