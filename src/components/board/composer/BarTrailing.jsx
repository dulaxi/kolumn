import { ArrowElbowDownLeft, Plus, Stop } from '@phosphor-icons/react'
import { isMacPlatform } from '../../../hooks/useKeyboardShortcuts'
import Button from '../../ui/Button'
import Kbd from '../../ui/Kbd'

/**
 * The bar's right end: the ⌘J hint, Run (Ask first, held), and one action
 * button — Stop while a run works, Add card for a card, Send otherwise.
 */
export default function BarTrailing({ keyHint, armed, running, addCard, sendDisabled, onSubmit, onStop }) {
  return (
    <>
      {keyHint && (
        <span aria-hidden="true" className="flex items-center gap-1 h-control shrink-0">
          <Kbd>{isMacPlatform() ? '⌘' : 'Ctrl'}</Kbd>
          <Kbd>J</Kbd>
        </span>
      )}
      {armed && !running && (
        <Button variant="secondary" size="sm" onClick={onSubmit} className="shrink-0">Run</Button>
      )}
      {running ? (
        <Button size="icon-sm" aria-label="Stop" onClick={onStop} className="shrink-0">
          {/* Same size as Send's icon below, so the swap doesn't jump. */}
          <Stop size={20} weight="fill" />
        </Button>
      ) : addCard ? (
        <Button size="icon-sm" aria-label="Add card" onClick={onSubmit} className="shrink-0">
          <Plus size={20} />
        </Button>
      ) : (
        <Button variant="ghost" size="icon-sm" aria-label="Send" disabled={sendDisabled} onClick={onSubmit} className="shrink-0">
          <ArrowElbowDownLeft size={20} />
        </Button>
      )}
    </>
  )
}
