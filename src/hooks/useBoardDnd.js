import { useState, useRef, useCallback, useMemo } from 'react'
import {
  pointerWithin,
  rectIntersection,
  MouseSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useBoardStore } from '../store/boardStore'
import { useGhostHoverStore } from '../store/ghostHoverStore'
import { useComposerContext } from '../store/composerContext'
import { useCardContextMenu } from '../store/cardSelection'
import { COMPOSER_DROP } from '../constants/composer'
import { useIsMobile } from './useMediaQuery'

// The touch sensor's hold tolerance. A touch drag whose finger stayed within
// it and whose card never left its place was a long press, not a move.
const TOUCH_TOLERANCE = 8

// Keyboard drag (audit A2): Space picks a card up and drops it, arrows move
// it, Escape puts it back. Enter is left out of `start` so Enter on the
// card still opens it (the open button is the drag activator).
export const KEYBOARD_CODES = { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter'] }

const isTouchDrag = (e) => !!e && (e.type?.startsWith('touch') || e.pointerType === 'touch')

// After a finger lifts, the browser may replay the touch as mouse events. The
// replayed mousedown would land "outside" the menu the long press just opened
// and close it, so swallow that one mousedown. The next touch (which brings
// its own), or a second's wait, ends the guard.
function swallowReplayedMouseDown() {
  if (typeof window === 'undefined') return
  const stop = (e) => { e.stopPropagation(); done() }
  const done = () => {
    window.removeEventListener('mousedown', stop, true)
    window.removeEventListener('touchstart', done, true)
    clearTimeout(timer)
  }
  window.addEventListener('mousedown', stop, true)
  window.addEventListener('touchstart', done, true)
  const timer = setTimeout(done, 1000)
}

/**
 * Drag-and-drop coordination for the kanban surface.
 *
 * Owns:
 *   - active card tracking (which card is being dragged)
 *   - sensor configuration (mouse with a 5px distance, touch with a hold
 *     delay, keyboard: Space / arrows / Escape on a card's open button)
 *   - collision detection (pointer-first; falls back to rect for column hits)
 *   - drag-start / drag-over / drag-end / drag-cancel handlers
 *
 * Internals:
 *   - During drag-over we rewrite local card positions optimistically
 *     (moveCardLocal) for fluid feedback. We only persist to Supabase
 *     once on drag-end via persistCardPositions.
 *   - We accumulate a Set of "affected" card IDs across drag-over
 *     events so the persist call gets every card whose position
 *     actually changed, not just the one being dragged.
 *   - dragOriginRef remembers the column the card started in so we
 *     can fire logCardMove if the drag crossed columns.
 *
 * Returns the props needed by <DndContext> plus the active-card state
 * needed by <DragOverlay>.
 */
// `sorted`: the columns show a sort other than manual, so a card's place in
// its column comes from the sort, not its position. Reordering within a
// column is off then (it would rewrite the hidden manual order); moving to
// another column still works.
export function useBoardDnd({ boardId, sorted = false }) {
  const [activeCardId, setActiveCardId] = useState(null)
  const affectedCardsRef = useRef(new Set())
  const dragOriginRef = useRef(null)
  // Where every card on the board sat when the drag began, so Esc can put
  // back whatever drag-over moved.
  const placementsRef = useRef(null)
  const isMobile = useIsMobile()

  const cards = useBoardStore((s) => s.cards)
  const moveCardLocal = useBoardStore((s) => s.moveCardLocal)
  const restoreCardPlacements = useBoardStore((s) => s.restoreCardPlacements)
  const persistCardPositions = useBoardStore((s) => s.persistCardPositions)
  const setDragging = useBoardStore((s) => s.setDragging)
  const logCardMove = useBoardStore((s) => s.logCardMove)

  // Both, always: a mouse drags after 5px of movement, a finger after a
  // 200ms hold (so a quick swipe still scrolls, and a still hold-and-lift is
  // a long press: the card menu). They never fire for the same input, so a
  // touch device with a mouse or trackpad gets both.
  const mouseSensor = useSensor(MouseSensor, { activationConstraint: { distance: 5 } })
  const touchSensor = useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: TOUCH_TOLERANCE } })
  // Up / Down step through cards (dnd-kit's sortable coordinates). Left /
  // Right jump a whole column: the sortable getter steps to the nearest
  // droppable to that side, which is often the card list's own edge a
  // couple of pixels over, so one press would land in the same column.
  const coordinateGetter = useCallback((event, args) => {
    if (event.code !== 'ArrowLeft' && event.code !== 'ArrowRight') {
      return sortableKeyboardCoordinates(event, args)
    }
    event.preventDefault()
    const { active, droppableRects } = args.context
    if (!active) return undefined
    const state = useBoardStore.getState()
    const cols = Object.values(state.columns)
      .filter((c) => c.board_id === boardId)
      .sort((a, b) => a.position - b.position)
    const at = cols.findIndex((c) => c.id === state.cards[active.id]?.column_id)
    const next = at === -1 ? null : cols[at + (event.code === 'ArrowRight' ? 1 : -1)]
    const rect = next && droppableRects.get(next.id)
    return rect ? { x: rect.left, y: rect.top } : undefined
  }, [boardId])
  const keyboardSensor = useSensor(KeyboardSensor, {
    coordinateGetter,
    keyboardCodes: KEYBOARD_CODES,
  })
  const sensors = useSensors(mouseSensor, touchSensor, keyboardSensor)

  const collisionDetection = useCallback((args) => {
    const pointerCollisions = pointerWithin(args)
    if (pointerCollisions.length > 0) return pointerCollisions
    // The composer bar only takes a drop with the pointer inside it.
    return rectIntersection({ ...args, droppableContainers: args.droppableContainers.filter((c) => c.id !== COMPOSER_DROP) })
  }, [])

  const getColumns = useCallback(() => {
    const state = useBoardStore.getState()
    return Object.values(state.columns)
      .filter((c) => c.board_id === boardId)
      .sort((a, b) => a.position - b.position)
  }, [boardId])

  const getColumnCards = useCallback((columnId) => {
    const state = useBoardStore.getState()
    return Object.values(state.cards)
      .filter((c) => c.column_id === columnId && !c.archived)
      .sort((a, b) => a.position - b.position)
  }, [])

  const findCol = useCallback((cardId) => {
    const cols = getColumns()
    const card = useBoardStore.getState().cards[cardId]
    return card ? (cols.find((col) => col.id === card.column_id) || null) : null
  }, [getColumns])

  const handleDragStart = useCallback((event) => {
    const id = event.active.id
    const state = useBoardStore.getState()
    const card = state.cards[id]
    const placements = {}
    for (const c of Object.values(state.cards)) {
      if (c.board_id === boardId && !c.archived) placements[c.id] = { column_id: c.column_id, position: c.position, completed: c.completed }
    }
    placementsRef.current = placements
    dragOriginRef.current = card
      ? { cardId: id, columnId: card.column_id, position: card.position, index: getColumnCards(card.column_id).findIndex((c) => c.id === id) }
      : null
    setActiveCardId(id)
    setDragging(true)
    affectedCardsRef.current = new Set([id])
    useGhostHoverStore.getState().clearHoverCard()
  }, [boardId, setDragging, getColumnCards])

  const handleDragOver = useCallback((event) => {
    const { active, over } = event
    if (!over) return

    const activeId = active.id
    const overId = over.id
    const cols = getColumns()

    const fromColumn = findCol(activeId)
    if (!fromColumn) return

    let toColumn = cols.find((col) => col.id === overId) || findCol(overId)
    if (!toColumn) return
    if (fromColumn.id === toColumn.id) return

    const fromCards = getColumnCards(fromColumn.id)
    const fromIndex = fromCards.findIndex((c) => c.id === activeId)

    const toCards = getColumnCards(toColumn.id)
    const overCardIndex = toCards.findIndex((c) => c.id === overId)
    const toIndex = overCardIndex !== -1 ? overCardIndex : toCards.length

    fromCards.forEach((c) => affectedCardsRef.current.add(c.id))
    toCards.forEach((c) => affectedCardsRef.current.add(c.id))

    moveCardLocal(boardId, fromColumn.id, toColumn.id, fromIndex, toIndex)
  }, [boardId, getColumns, findCol, getColumnCards, moveCardLocal])

  // Esc mid-drag: drag-over may already have carried the card into another
  // column locally (nothing persisted yet). Put everything back.
  const handleDragCancel = useCallback(() => {
    setActiveCardId(null)
    setDragging(false)
    if (placementsRef.current) restoreCardPlacements(placementsRef.current)
    placementsRef.current = null
    affectedCardsRef.current = new Set()
    dragOriginRef.current = null
  }, [setDragging, restoreCardPlacements])

  const handleDragEnd = useCallback((event) => {
    const { active, over } = event
    setActiveCardId(null)
    setDragging(false)
    placementsRef.current = null

    // Long press on touch: the TouchSensor picked the card up after its hold
    // delay, but the finger was lifted without moving it. That is a phone's
    // right-click: open the card menu at the touch point and move nothing.
    // (dnd-kit swallows the click that follows an activated drag, so the card
    // doesn't also open.)
    const origin = dragOriginRef.current
    const still = !event.delta || Math.hypot(event.delta.x, event.delta.y) < TOUCH_TOLERANCE
    if (origin && isTouchDrag(event.activatorEvent) && still) {
      const card = useBoardStore.getState().cards[active.id]
      const inPlace = card && card.column_id === origin.columnId
        && getColumnCards(origin.columnId).findIndex((c) => c.id === active.id) === origin.index
      if (inPlace) {
        dragOriginRef.current = null
        affectedCardsRef.current = new Set()
        const point = event.activatorEvent.touches?.[0] ?? event.activatorEvent.changedTouches?.[0] ?? event.activatorEvent
        swallowReplayedMouseDown()
        useCardContextMenu.getState().openAt(active.id, point.clientX, point.clientY)
        return
      }
    }

    // Dropped on the composer bar: the card joins the ask as context and
    // stays where it was. Any column it was carried over on the way is undone
    // locally (nothing was persisted yet), and nothing is persisted now.
    if (over?.id === COMPOSER_DROP) {
      const card = useBoardStore.getState().cards[active.id]
      if (card && origin && card.column_id !== origin.columnId) {
        const fromIndex = getColumnCards(card.column_id).findIndex((c) => c.id === active.id)
        const back = Math.max(0, Math.min(origin.index, getColumnCards(origin.columnId).length))
        moveCardLocal(boardId, card.column_id, origin.columnId, fromIndex, back)
      }
      dragOriginRef.current = null
      affectedCardsRef.current = new Set()
      if (card) useComposerContext.getState().add(boardId, active.id)
      return
    }

    const flush = () => {
      persistCardPositions([...affectedCardsRef.current], { movedCardId: active.id })
      affectedCardsRef.current = new Set()
    }

    if (!over) return flush()

    const activeId = active.id
    const activeCardExists = useBoardStore.getState().cards[activeId]
    if (!activeCardExists) return flush()

    const overId = over.id
    const cols = getColumns()
    const fromColumn = findCol(activeId)
    if (!fromColumn) return flush()

    const toColumn = cols.find((col) => col.id === overId) || findCol(overId)

    // Same-column reorder (not while sorted: the sort decides the order)
    if (toColumn && fromColumn.id === toColumn.id && !sorted) {
      const colCards = getColumnCards(fromColumn.id)
      const fromIndex = colCards.findIndex((c) => c.id === activeId)
      const toIndex = colCards.findIndex((c) => c.id === overId)
      if (fromIndex !== toIndex && fromIndex !== -1 && toIndex !== -1) {
        colCards.forEach((c) => affectedCardsRef.current.add(c.id))
        moveCardLocal(boardId, fromColumn.id, toColumn.id, fromIndex, toIndex)
      }
    }

    // Detect cross-column move (origin column ≠ current column)
    let movedCrossColumn = false
    if (dragOriginRef.current) {
      const { cardId: draggedId, columnId: origColumnId, position: origPosition } = dragOriginRef.current
      const currentCard = useBoardStore.getState().cards[draggedId]
      if (currentCard && currentCard.column_id !== origColumnId) {
        movedCrossColumn = true
        logCardMove(draggedId, origColumnId, currentCard.column_id, origPosition, currentCard.position)
      }
      dragOriginRef.current = null
    }

    persistCardPositions([...affectedCardsRef.current], { movedCrossColumn, movedCardId: activeId })
    affectedCardsRef.current = new Set()
  }, [boardId, sorted, getColumns, findCol, getColumnCards, moveCardLocal, persistCardPositions, setDragging, logCardMove])

  // What dnd-kit's live region says during a drag, by card and column
  // title (its defaults read out ids).
  const accessibility = useMemo(() => {
    const cardTitle = (id) => useBoardStore.getState().cards[id]?.title || 'Card'
    const columnTitle = (overId) => {
      const state = useBoardStore.getState()
      const col = state.columns[overId] || state.columns[state.cards[overId]?.column_id]
      return col?.title || 'the board'
    }
    const where = (over) => {
      if (!over) return 'no column'
      if (over.id === COMPOSER_DROP) return 'the composer'
      return columnTitle(over.id)
    }
    return {
      screenReaderInstructions: {
        draggable: 'To pick up a card, press Space. While dragging, use the arrow keys to move it. Press Space again to drop it, or Escape to cancel.',
      },
      announcements: {
        onDragStart: ({ active }) => `Picked up ${cardTitle(active.id)}.`,
        onDragOver: ({ active, over }) => `${cardTitle(active.id)} is over ${where(over)}.`,
        onDragEnd: ({ active, over }) => `Dropped ${cardTitle(active.id)} in ${where(over)}.`,
        onDragCancel: ({ active }) => `Cancelled. ${cardTitle(active.id)} is back where it was.`,
      },
    }
  }, [])

  const dndContextProps = useMemo(() => ({
    sensors,
    accessibility,
    collisionDetection,
    onDragStart: handleDragStart,
    onDragOver: handleDragOver,
    onDragEnd: handleDragEnd,
    onDragCancel: handleDragCancel,
  }), [sensors, accessibility, collisionDetection, handleDragStart, handleDragOver, handleDragEnd, handleDragCancel])

  const activeCard = activeCardId ? cards[activeCardId] : null

  return {
    dndContextProps,
    activeCardId,
    activeCard,
    isMobile,
  }
}
