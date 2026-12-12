import { ArrowElbowDownLeft, Plus, Stop } from '@phosphor-icons/react'
import { useMediaQuery } from '../../../hooks/useMediaQuery'
import { isMacPlatform } from '../../../hooks/useKeyboardShortcuts'
import Button from '../../ui/Button'
import Tooltip from '../../ui/Tooltip'
import Kbd from '../../ui/Kbd'
import Badge from '../../ui/Badge'

/**
 * The bar's right end: the ⌘J hint (not on touch screens), Run (Ask first,
 * held), the live preview's "N cards" badge, and one action button — Stop while a run works, Add card for a card, Send otherwise.
 */
export default function BarTrailing({ keyHint, previewCount = 0, armed, running, addCard, sendDisabled, onSubmit, onStop }) {
  const touch = useMediaQuery('(pointer: coarse)')
  return (
    <>
      {keyHint && !touch && (
        <span aria-hidden="true" className="flex items-center gap-1 h-control shrink-0">
          <Kbd>{isMacPlatform() ? '⌘' : 'Ctrl'}</Kbd>
          <Kbd>J</Kbd>
        </span>
      )}
      {armed && !running && (
        <Button variant="secondary" size="sm" onClick={onSubmit} className="shrink-0">Run</Button>
      )}
      {previewCount > 0 && !running && (
        <Badge tone="accent" className="shrink-0">{previewCount === 1 ? '1 card' : `${previewCount} cards`}</Badge>
      )}
      {running ? (
        <Tooltip content="Stop">
          <Button size="icon-sm" aria-label="Stop" onClick={onStop} className="shrink-0">
            {/* Same size as Send's icon below, so the swap doesn't jump. */}
            <Stop size={20} weight="fill" />
          </Button>
        </Tooltip>
      ) : addCard ? (
        <Tooltip content="Add card">
          <Button size="icon-sm" aria-label="Add card" onClick={onSubmit} className="shrink-0">
            <Plus size={20} />
          </Button>
        </Tooltip>
      ) : (
        <Tooltip content="Send">
          <Button variant="ghost" size="icon-sm" aria-label="Send" disabled={sendDisabled} onClick={onSubmit} className="shrink-0">
            <ArrowElbowDownLeft size={20} />
          </Button>
        </Tooltip>
      )}
    </>
  )
}
