import { useState, useRef, useEffect, useMemo } from 'react'
import { selectBoardColumns } from '../../store/selectors'
import { boardScrollEdges, edgeMask } from './boardEdgeMask'
import { Plus, X } from '@phosphor-icons/react'
import { DndContext, DragOverlay } from '@dnd-kit/core'
import { useBoardStore } from '../../store/boardStore'
import { useBoardDnd } from '../../hooks/useBoardDnd'
import { useGhostHoverStore } from '../../store/ghostHoverStore'
import { useSettingsStore } from '../../store/settingsStore'
import { deriveGhosts } from '../../lib/moveGhosts'
import Column from './Column'
import Card from './Card'
import QuickAddBar from './QuickAddBar'
import PixelKlay from '../klay/PixelKlay'
import ThinkingWave from '../ui/ThinkingWave'

export default function BoardView({ boardId, onCardClick, onCreateCard, inlineCardId, onInlineDone, selectedCardId, filters, sortBy }) {
  const [isAddingColumn, setIsAddingColumn] = useState(false)
  const [newColumnTitle, setNewColumnTitle] = useState('')
  const [addingColumn, setAddingColumn] = useState(false)
  const inputRef = useRef(null)

  const board = useBoardStore((s) => s.boards[boardId])
  // True while this board's cards are being lazy-loaded (first visit this
  // session) — columns render skeleton cards instead of a false empty state.
  const cardsLoading = useBoardStore((s) => !!s._loadingBoardCards?.has(boardId))
  const columnSelector = useMemo(() => selectBoardColumns(boardId), [boardId])
  const boardColumns = useBoardStore(columnSelector)

  // Which edges have more board beyond them. Recomputed on scroll and on
  // resize, because a window wide enough to show every column has no overflow
  // and must not fade at all. See boardEdgeMask.js for the mask itself.
  const scrollRef = useRef(null)
  const [edges, setEdges] = useState({ start: false, end: false })

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return undefined
    const update = () => setEdges(boardScrollEdges(el))
    update()
    el.addEventListener('scroll', update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => {
      el.removeEventListener('scroll', update)
      ro.disconnect()
    }
  }, [boardColumns.length])

  const boardMask = edgeMask(edges)
  const addColumn = useBoardStore((s) => s.addColumn)
  const completeCard = useBoardStore((s) => s.completeCard)

  const ghostArmed = useSettingsStore((s) => !!s.ghostBoards[boardId])
  const hoverCardId = useGhostHoverStore((s) => s.hoverCardId)
  // Subscribe to ONLY the hovered card (null when not hovering) — keeps this
  // component off the full cards slice.
  const hoverCard = useBoardStore((s) => (ghostArmed && hoverCardId) ? s.cards[hoverCardId] : null)

  const ghostPlacements = useMemo(() => {
    if (!hoverCard?.last_move) return []
    const columnIds = boardColumns.map((c) => c.id)
    return deriveGhosts([hoverCard.last_move], columnIds).map((p) =>
      // Deleted origin column -> float at the top of the card's current column.
      p.columnId ? p : { ...p, columnId: hoverCard.column_id, position: 0, floating: true }
    )
  }, [hoverCard, boardColumns])

  const ghostInfo = hoverCard?.last_move ? {
    card: hoverCard,
    moverName: hoverCard.last_move.moved_by_name || 'Someone',
    moverColor: hoverCard.last_move.moved_by_color || null,
    moverIcon: hoverCard.last_move.moved_by_icon || null,
    movedAt: hoverCard.last_move.moved_at || null,
  } : null

  const { dndContextProps, activeCardId, activeCard, isMobile } = useBoardDnd({ boardId, boardColumns })

  useEffect(() => {
    if (isAddingColumn && inputRef.current) inputRef.current.focus()
  }, [isAddingColumn])

  if (!board) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-6">
        <p className="text-sm text-[var(--text-muted)]">Select a board from the sidebar to get started</p>
      </div>
    )
  }

  const handleAddColumn = async () => {
    if (addingColumn) return
    const trimmed = newColumnTitle.trim()
    if (trimmed) {
      setAddingColumn(true)
      await addColumn(boardId, trimmed)
      setAddingColumn(false)
    }
    setNewColumnTitle('')
    setIsAddingColumn(false)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleAddColumn()
    } else if (e.key === 'Escape') {
      setNewColumnTitle('')
      setIsAddingColumn(false)
    }
  }

  return (
    <DndContext {...dndContextProps}>
      <QuickAddBar boardId={boardId} hidden={!!inlineCardId} />
      {/* Cards lazy-loading (first visit to this board this session): columns
          are real, cards are in flight — Klay grows over the empty card area
          instead of a false empty-board state. Same composition as the route
          loader (RouteLoadingShell) so loading-Klay reads as one gesture. */}
      {cardsLoading && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-3">
          <PixelKlay animation="tap" scale={6} label="Klay loading cards" />
          <span className="font-mono text-xs text-[var(--text-muted)]">
            <ThinkingWave />
          </span>
        </div>
      )}
      {/* The board is masked, not veiled: content genuinely fades to
          transparent at an edge it can still scroll past, so the page shows
          through it. A gradient overlay in the page colour would wash the last
          column instead of dissolving it — that is the vignette the marketing
          template previews got rid of.

          Only the edges with more content beyond them fade. Scroll to the far
          right and the right fade lifts, so the final column is never dimmed
          for no reason. */}
      <div
        ref={scrollRef}
        data-board-scroll
        style={{ maskImage: boardMask, WebkitMaskImage: boardMask }}
        /* Full-bleed on BOTH sides. <main> pads the page by 16/32px, and the
           strip used to stop at that padding — so a column was sliced short of
           the screen with a band of dead space beyond it, which reads as a
           broken card rather than as more board. The same thing happened
           against the sidebar once you scrolled right.

           The negative margin cancels the page padding so columns run edge to
           edge, and the identical padding INSIDE the scroller keeps the
           resting layout unchanged: the first column still lines up with the
           page title, and the last one sits the same distance from the right
           when you reach the end.

           scroll-padding matches that inner padding so a snapped column on
           mobile lands beside the title rather than under the padding — the
           previous scroll-pl-0 was correct only while the padding was 0. */
        className="flex gap-3 sm:gap-5 overflow-x-auto h-full snap-x snap-mandatory sm:snap-none overscroll-x-contain -mx-4 sm:-mx-8 px-4 sm:px-8 scroll-pl-4 sm:scroll-pl-8"
      >
        {boardColumns.map((column) => (
          <Column
            key={column.id}
            column={column}
            boardId={boardId}
            onCardClick={onCardClick}
            onCreateCard={onCreateCard}
            onCompleteCard={completeCard}
            inlineCardId={inlineCardId}
            onInlineDone={onInlineDone}
            selectedCardId={selectedCardId}
            filters={filters}
            sortBy={sortBy}
            ghosts={ghostPlacements.filter((p) => p.columnId === column.id)}
            ghostInfo={ghostInfo}
          />
        ))}

        {/* Add section */}
        <div className="shrink-0 w-[calc(100vw-3.5rem)] sm:w-[260px] lg:w-[290px] snap-start">
          {isAddingColumn ? (
            <div className="bg-[var(--surface-card)] rounded-lg border border-[var(--border-default)] shadow-sm p-3 space-y-2">
              <input
                ref={inputRef}
                value={newColumnTitle}
                onChange={(e) => setNewColumnTitle(e.target.value)}
                onKeyDown={handleKeyDown}
                onBlur={() => { if (!addingColumn) handleAddColumn() }}
                placeholder="Section name"
                className="w-full text-[13px] px-0 py-0 border-none focus:outline-none focus:ring-0 placeholder-[var(--text-faint)] bg-transparent"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onMouseDown={(e) => { e.preventDefault(); handleAddColumn() }}
                  disabled={addingColumn}
                  className="px-3 py-1.5 text-xs font-medium bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] rounded-md hover:shadow-[0_0_0_2px_var(--btn-primary-bg)] transition-[color,background-color,box-shadow] disabled:opacity-50"
                >
                  {addingColumn ? 'Adding...' : 'Add section'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNewColumnTitle('')
                    setIsAddingColumn(false)
                  }}
                  className="p-1 rounded hover:bg-[var(--surface-hover)] text-[var(--text-muted)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsAddingColumn(true)}
              className="flex items-center gap-2 w-full px-0.5 py-2 text-[13px] text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add section
            </button>
          )}
        </div>
      </div>

      {/* Deliberately no drop animation: the 2026-07-28 motion pass tried
          dnd-kit's default ~250ms settle and it was reverted by choice —
          instant placement feels better here. Don't re-enable casually. */}
      <DragOverlay dropAnimation={null}>
        {activeCardId && activeCard ? (
          <div className={`${isMobile ? 'scale-105 shadow-xl' : 'rotate-2'} opacity-90`}>
            <Card card={activeCard} onClick={() => {}} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}
