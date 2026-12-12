import { useMemo } from 'react'
import { create } from 'zustand'
import { useBoardStore } from './boardStore'

// The cards you have picked on a board (⌘/Ctrl/Shift-click, or "Add to
// selection" in a card's right-click menu). One board at a time: toggling on
// another board starts over. Not persisted — a selection is a gesture, not data.
export const useCardSelection = create((set) => ({
  boardId: null,
  ids: [],
  toggle: (boardId, cardId) =>
    set((s) => {
      const base = s.boardId === boardId ? s.ids : []
      const ids = base.includes(cardId) ? base.filter((id) => id !== cardId) : [...base, cardId]
      return { boardId, ids }
    }),
  add: (boardId, cardId) =>
    set((s) => {
      const base = s.boardId === boardId ? s.ids : []
      return base.includes(cardId) ? { boardId, ids: base } : { boardId, ids: [...base, cardId] }
    }),
  clear: () => set((s) => (s.ids.length || s.boardId ? { boardId: null, ids: [] } : s)),
  // Drops ids whose cards no longer exist (deleted, or moved off the board).
  prune: (existingIds) =>
    set((s) => {
      const ids = s.ids.filter((id) => existingIds.has(id))
      return ids.length === s.ids.length ? s : { ids }
    }),
}))

const NONE = []

// This board's selected ids that still exist in the board store. Reference-
// stable while neither the selection nor the cards map changes.
export function useSelectedCardIds(boardId) {
  const selBoard = useCardSelection((s) => s.boardId)
  const ids = useCardSelection((s) => s.ids)
  const cards = useBoardStore((s) => s.cards)
  return useMemo(() => {
    if (selBoard !== boardId) return NONE
    const live = ids.filter((id) => cards[id])
    return live.length ? live : NONE
  }, [selBoard, ids, cards, boardId])
}

// The open right-click menu: which card, and where the pointer was.
export const useCardContextMenu = create((set) => ({
  menu: null,
  openAt: (cardId, x, y) => set({ menu: { cardId, x, y } }),
  close: () => set({ menu: null }),
}))
