import { useMemo } from 'react'
import { create } from 'zustand'
import { useBoardStore } from './boardStore'

// Cards dropped on the board composer's bar: extra context for the next ask,
// beside the picked cards (cardSelection). One board at a time, not persisted.
export const useComposerContext = create((set) => ({
  boardId: null,
  ids: [],
  add: (boardId, cardId) =>
    set((s) => {
      const base = s.boardId === boardId ? s.ids : []
      return base.includes(cardId) ? { boardId, ids: base } : { boardId, ids: [...base, cardId] }
    }),
  remove: (cardId) => set((s) => (s.ids.includes(cardId) ? { ids: s.ids.filter((id) => id !== cardId) } : s)),
  clear: () => set((s) => (s.ids.length || s.boardId ? { boardId: null, ids: [] } : s)),
}))

const NONE = []

// This board's dropped ids whose cards still exist.
export function useDroppedCardIds(boardId) {
  const dropBoard = useComposerContext((s) => s.boardId)
  const ids = useComposerContext((s) => s.ids)
  const cards = useBoardStore((s) => s.cards)
  return useMemo(() => {
    if (dropBoard !== boardId) return NONE
    const live = ids.filter((id) => cards[id])
    return live.length ? live : NONE
  }, [dropBoard, ids, cards, boardId])
}
