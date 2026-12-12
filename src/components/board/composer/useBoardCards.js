import { useMemo } from 'react'
import { useBoardStore } from '../../../store/boardStore'
import { selectCardLabels } from '../../../store/selectors'

/**
 * This board's cards, columns (by position) and the label text per card, each
 * memoised on the store slice it reads, so the pure matchers downstream get
 * stable inputs and never re-run for an unrelated store change.
 */
export default function useBoardCards(boardId) {
  const cards = useBoardStore((s) => s.cards)
  const columns = useBoardStore((s) => s.columns)
  const labels = useBoardStore((s) => s.labels)
  const cardLabels = useBoardStore((s) => s.cardLabels)

  const boardColumns = useMemo(
    () => Object.values(columns).filter((c) => c.board_id === boardId).sort((a, b) => a.position - b.position),
    [columns, boardId],
  )
  const boardCards = useMemo(
    () => Object.values(cards).filter((c) => c.board_id === boardId),
    [cards, boardId],
  )
  const labelsByCard = useMemo(() => {
    const state = { labels, cardLabels }
    const map = new Map()
    for (const c of boardCards) {
      const names = selectCardLabels(c.id)(state).map((l) => l.text)
      if (names.length) map.set(c.id, names)
    }
    return map
  }, [boardCards, labels, cardLabels])

  return { boardCards, boardColumns, labelsByCard }
}
