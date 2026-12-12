import { useState, useRef, useCallback, useMemo } from 'react'
import {
  pointerWithin,
  rectIntersection,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'
import { useBoardStore } from '../store/boardStore'
import { useGhostHoverStore } from '../store/ghostHoverStore'
import { useComposerContext } from '../store/composerContext'
import { useCardContextMenu } from '../store/cardSelection'
import { COMPOSER_DROP } from '../constants/composer'
import { useIsMobile, useMediaQuery } from './useMediaQuery'

// The touch sensor's hold tolerance. A touch drag whose finger stayed within
// it and whose card never left its place was a long press, not a move.
const TOUCH_TOLERANCE = 8

const isTouchEvent = (e) => !!e && (e.type?.startsWith('touch') || e.pointerType === 'touch')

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
 *   - active card / column tracking (which item is being dragged)
 *   - sensor configuration (pointer for a mouse, touch with delay for a finger)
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
export function useBoardDnd({ boardId, boardColumns }) {
  const [activeCardId, setActiveCardId] = useState(null)
  const [activeColumnId, setActiveColumnId] = useState(null)
  const affectedCardsRef = useRef(new Set())
  const dragOriginRef = useRef(null)
  const isMobile = useIsMobile()

  const cards = useBoardStore((s) => s.cards)
  const moveCardLocal = useBoardStore((s) => s.moveCardLocal)
  const persistCardPositions = useBoardStore((s) => s.persistCardPositions)
  const setDragging = useBoardStore((s) => s.setDragging)
  const logCardMove = useBoardStore((s) => s.logCardMove)
  const reorderColumns = useBoardStore((s) => s.reorderColumns)

  const pointerSensor = useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  const touchSensor = useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: TOUCH_TOLERANCE } })
  // Picked by input, not width: a finger (phone or tablet) gets the hold-to-
  // pick-up TouchSensor, so a still hold-and-lift is a long press (the card
  // menu); a mouse gets the PointerSensor at any window width.
  const coarse = useMediaQuery('(pointer: coarse)')
  const sensors = useSensors(coarse ? touchSensor : pointerSensor)

  const collisionDetection = useCallback((args) => {
    if (activeColumnId) return pointerWithin(args)
    const pointerCollisions = pointerWithin(args)
    if (pointerCollisions.length > 0) return pointerCollisions
    // The composer bar only takes a drop with the pointer inside it.
    return rectIntersection({ ...args, droppableContainers: args.droppableContainers.filter((c) => c.id !== COMPOSER_DROP) })
  }, [activeColumnId])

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

    if (state.columns[id]) {
      setActiveColumnId(id)
      return
    }

    const card = state.cards[id]
    dragOriginRef.current = card
      ? { cardId: id, columnId: card.column_id, position: card.position, index: getColumnCards(card.column_id).findIndex((c) => c.id === id) }
      : null
    setActiveCardId(id)
    setDragging(true)
    affectedCardsRef.current = new Set([id])
    useGhostHoverStore.getState().clearHoverCard()
  }, [setDragging, getColumnCards])

  const handleDragOver = useCallback((event) => {
    const { active, over } = event
    if (!over) return
    if (activeColumnId) return // column drags handled in dragEnd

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
  }, [boardId, activeColumnId, getColumns, findCol, getColumnCards, moveCardLocal])

  const handleDragCancel = useCallback(() => {
    setActiveCardId(null)
    setActiveColumnId(null)
    setDragging(false)
    affectedCardsRef.current = new Set()
    dragOriginRef.current = null
  }, [setDragging])

  const handleDragEnd = useCallback((event) => {
    const { active, over } = event
    setActiveCardId(null)
    setDragging(false)

    // Column drag end
    if (activeColumnId) {
      setActiveColumnId(null)
      if (over && active.id !== over.id) {
        const colIds = boardColumns.map((c) => c.id)
        const oldIdx = colIds.indexOf(active.id)
        const newIdx = colIds.indexOf(over.id)
        if (oldIdx !== -1 && newIdx !== -1) {
          reorderColumns(boardId, arrayMove(colIds, oldIdx, newIdx))
        }
      }
      return
    }

    // Long press on touch: the TouchSensor picked the card up after its hold
    // delay, but the finger was lifted without moving it. That is a phone's
    // right-click: open the card menu at the touch point and move nothing.
    // (dnd-kit swallows the click that follows an activated drag, so the card
    // doesn't also open.)
    const origin = dragOriginRef.current
    const still = !event.delta || Math.hypot(event.delta.x, event.delta.y) < TOUCH_TOLERANCE
    if (origin && isTouchEvent(event.activatorEvent) && still) {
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
      persistCardPositions([...affectedCardsRef.current])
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

    // Same-column reorder
    if (toColumn && fromColumn.id === toColumn.id) {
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

    persistCardPositions([...affectedCardsRef.current], { movedCrossColumn })
    affectedCardsRef.current = new Set()
  }, [boardId, activeColumnId, boardColumns, reorderColumns, getColumns, findCol, getColumnCards, moveCardLocal, persistCardPositions, setDragging, logCardMove])

  const dndContextProps = useMemo(() => ({
    sensors,
    collisionDetection,
    onDragStart: handleDragStart,
    onDragOver: handleDragOver,
    onDragEnd: handleDragEnd,
    onDragCancel: handleDragCancel,
  }), [sensors, collisionDetection, handleDragStart, handleDragOver, handleDragEnd, handleDragCancel])

  const activeCard = activeCardId ? cards[activeCardId] : null

  return {
    dndContextProps,
    activeCardId,
    activeCard,
    isMobile,
  }
}
