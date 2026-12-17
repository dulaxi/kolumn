import { useEffect, useMemo } from 'react'
import { useBoardStore } from '../store/boardStore'
import { sessionBoards } from '../store/agentSessions'
import { cardsOnBoards } from '../components/board/agentSessionFacts'

// Every card on an agent session's boards (a session can own several), loading
// the boards whose cards or columns aren't in the board store yet. `boardKey`
// changes only when the session gains or loses a board; `loaded` is true once
// every one of its boards' cards has arrived.
export function useSessionBoardCards(sessionId) {
  const boards = useBoardStore((s) => s.boards)
  const allCards = useBoardStore((s) => s.cards)
  const loadedBoards = useBoardStore((s) => s._loadedBoardCards)

  const boardKey = sessionBoards({ id: sessionId }, boards).map((b) => b.id).join(',')
  const boardIds = useMemo(() => boardKey.split(',').filter(Boolean), [boardKey])

  useEffect(() => {
    const store = useBoardStore.getState()
    for (const id of boardIds) {
      if (!store._loadedBoardCards?.has(id)) store.fetchBoardCards(id)
      if (!Object.values(store.columns).some((c) => c.board_id === id)) store.fetchBoardColumns(id)
    }
  }, [boardIds])

  const cards = useMemo(() => cardsOnBoards(boardIds, allCards), [boardIds, allCards])
  const loaded = boardIds.length > 0 && boardIds.every((id) => loadedBoards?.has(id))
  return { boardKey, boardIds, cards, loaded }
}
