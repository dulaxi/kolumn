import { useMemo } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { COMPOSER_DROP } from '../../../constants/composer'
import { smartHint } from '../../../lib/composerHint'
import { dayKey } from '../../../lib/composerPreview'
import { useBoardStore } from '../../../store/boardStore'
import { useCardSelection, useSelectedCardIds } from '../../../store/cardSelection'
import { useComposerContext, useDroppedCardIds } from '../../../store/composerContext'

/**
 * The cards the bar is asking about: those picked on the board plus those
 * dropped on the bar (each once), the bar's droppable, and the placeholder
 * that says which. `running` blanks the placeholder. `hint` is the smart
 * line for an empty bar ({ text, cmd }, empty text when nothing is due).
 */
export default function useContextCards(boardId, running, { boardCards, boardColumns }) {
  const cards = useBoardStore((s) => s.cards)
  const selectedIds = useSelectedCardIds(boardId)
  const droppedIds = useDroppedCardIds(boardId)
  const { setNodeRef: dropRef, isOver, active: dragged } = useDroppable({ id: COMPOSER_DROP })

  const ids = useMemo(
    () => [...selectedIds, ...droppedIds.filter((id) => !selectedIds.includes(id))],
    [selectedIds, droppedIds],
  )
  // The day is a dep, so "overdue" is recomputed when midnight passes.
  const day = dayKey(new Date())
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const hint = useMemo(() => smartHint(boardCards, boardColumns, new Date()), [boardCards, boardColumns, day])
  const chips = ids.map((id) => ({ id, title: cards[id]?.title ?? '' }))
  const dropLook = isOver && Boolean(dragged && cards[dragged.id])

  let placeholder = 'Add a card, or ask Kolumn'
  if (running) placeholder = ''
  else if (dropLook) placeholder = 'Drop to ask about this card'
  else if (ids.length === 1) placeholder = 'Ask about this card'
  else if (ids.length > 1) placeholder = `Ask about these ${ids.length} cards`

  return {
    dropRef,
    dropLook,
    dropped: droppedIds.length,
    chips,
    titles: chips.map((c) => c.title),
    placeholder,
    hint,
    remove: (id) => {
      if (selectedIds.includes(id)) useCardSelection.getState().toggle(boardId, id)
      useComposerContext.getState().remove(id)
    },
  }
}
