import { useBoardStore } from '../../../store/boardStore'

// Move a card to the end of another column the way a drag does (audit A2's
// "Move to", the non-drag path of WCAG 2.5.7): reorder both columns locally,
// log the move (activity + last_move ghost), then persist every position
// that changed in one write. Returns false when there is nothing to move.
export function moveCardToColumn(boardId, cardId, toColumnId) {
  const s = useBoardStore.getState()
  const card = s.cards[cardId]
  if (!card || card.column_id === toColumnId || !s.columns[toColumnId]) return false
  const inColumn = (columnId) => Object.values(s.cards)
    .filter((c) => c.column_id === columnId && !c.archived)
    .sort((a, b) => a.position - b.position)
  const from = inColumn(card.column_id)
  const to = inColumn(toColumnId)
  const fromIndex = from.findIndex((c) => c.id === cardId)
  if (fromIndex === -1) return false

  s.moveCardLocal(boardId, card.column_id, toColumnId, fromIndex, to.length)
  const moved = useBoardStore.getState().cards[cardId]
  s.logCardMove(cardId, card.column_id, toColumnId, card.position, moved.position)
  s.persistCardPositions([...from, ...to].map((c) => c.id), { movedCrossColumn: true, movedCardId: cardId })
  return true
}
