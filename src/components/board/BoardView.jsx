import { useState, useRef, useEffect, useMemo, useContext } from 'react'
import { selectBoardColumns } from '../../store/selectors'
import { boardScrollEdges, edgeMask } from './boardEdgeMask'
import { CaretDown, Plus } from '@phosphor-icons/react'
import { DndContext, DragOverlay } from '@dnd-kit/core'
import { useBoardStore } from '../../store/boardStore'
import { useBoardDnd } from '../../hooks/useBoardDnd'
import { useGhostHoverStore } from '../../store/ghostHoverStore'
import { useSettingsStore } from '../../store/settingsStore'
import { deriveGhosts } from '../../lib/moveGhosts'
import Column from './Column'
import Card from './Card'
import BoardComposer from './composer/BoardComposer'
import ComposerDock from './composer/ComposerDock'
import SelectionMenu from './composer/SelectionMenu'
import CardContextMenu from './composer/CardContextMenu'
import { useCardSelection, useCardContextMenu } from '../../store/cardSelection'
import { useComposerContext } from '../../store/composerContext'
import PixelKlay from '../klay/PixelKlay'
import ThinkingWave from '../ui/ThinkingWave'
import useReducedMotion from '../../hooks/useReducedMotion'
import Button from '../ui/Button'
import Menu from '../ui/Menu'
import { ColumnActions, useColumnActionsRegistry } from './columnActions'
import ColumnMenuItems from './ColumnMenuItems'

export default function BoardView({ boardId, onOpenInstructions, onCardClick, onCreateCard, inlineCardId, onInlineDone, selectedCardId, filters, sortBy }) {
  const [isAddingColumn, setIsAddingColumn] = useState(false)
  const [newColumnTitle, setNewColumnTitle] = useState('')
  const [addingColumn, setAddingColumn] = useState(false)
  const inputRef = useRef(null)
  // A half-typed section name belongs to the board it was typed on.
  const [stateBoardId, setStateBoardId] = useState(boardId)
  if (stateBoardId !== boardId) {
    setStateBoardId(boardId)
    setIsAddingColumn(false)
    setNewColumnTitle('')
  }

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

  const columnActions = useColumnActionsRegistry()
  const { dndContextProps, activeCardId, activeCard, isMobile } = useBoardDnd({ boardId, sorted: !!sortBy && sortBy !== 'manual' })
  // Phones show one full-width column at a time — nothing peeks in from the
  // right, so a fade there would only dim the cards you're reading. The
  // column tabs already say there is more board.
  const boardMask = isMobile ? undefined : edgeMask(edges)

  // A selection, and an open card menu, belong to one board: leaving it (or
  // the page) drops both, so a stale menu never comes back.
  useEffect(() => {
    const reset = () => {
      useCardSelection.getState().clear()
      useCardContextMenu.getState().close()
      useComposerContext.getState().clear()
    }
    reset()
    return reset
  }, [boardId])

  // The composer grows with its text. Its live height goes on the board area
  // as --composer-h, so the board panel (a sibling there) always ends above it.
  const composerRef = useRef(null)
  const hasBoard = !!board
  useEffect(() => {
    const el = composerRef.current
    const area = el?.closest('[data-board-area]')
    if (!el || !area) return undefined
    const publish = () => area.style.setProperty('--composer-h', `${el.offsetHeight}px`)
    publish()
    const ro = new ResizeObserver(publish)
    ro.observe(el)
    return () => {
      ro.disconnect()
      area.style.removeProperty('--composer-h')
    }
  }, [hasBoard])

  // Escape clears the selection, unless it is meant for something else: a
  // field being typed in, or an open dialog/menu (those handle their own).
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      if (!useCardSelection.getState().ids.length) return
      const t = document.activeElement
      if (t && (t.matches?.('input, textarea, select') || t.isContentEditable)) return
      if (document.querySelector('[aria-modal="true"], [role="menu"]')) return
      useCardSelection.getState().clear()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (isAddingColumn && inputRef.current) inputRef.current.focus()
  }, [isAddingColumn])

  if (!board) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-6">
        <p className="text-body text-[var(--text-muted)]">Select a board from the sidebar to get started</p>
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
    <ColumnActions.Provider value={columnActions}>
    <DndContext {...dndContextProps}>
      <CardContextMenu boardId={boardId} onOpenCard={onCardClick} />
      {/* Cards lazy-loading (first visit to this board this session): columns
          are real, cards are in flight — Klay grows over the empty card area
          instead of a false empty-board state. Same composition as the route
          loader (RouteLoadingShell) so loading-Klay reads as one gesture. */}
      {cardsLoading && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-3">
          <PixelKlay animation="tap" px={2} label="Klay loading cards" />
          <span className="font-mono text-caption text-[var(--text-muted)]">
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
      {/* Phones: column tabs (claude.ai's settings-pill pattern) above
          full-width, one-at-a-time columns. The wrapper turns the strip into
          the flexible child so the tab row can sit on top of it. */}
      <div className="h-full flex flex-col">
      {isMobile && <ColumnTabs columns={boardColumns} scrollRef={scrollRef} />}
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
        className="relative flex gap-8 sm:gap-5 overflow-x-auto scrollbar-none flex-1 min-h-0 snap-x snap-mandatory sm:snap-none overscroll-x-contain -mx-4 sm:-mx-8 px-4 sm:px-8 scroll-pl-4 sm:scroll-pl-8"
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
        <div className="shrink-0 w-[calc(100vw-2rem)] sm:w-[260px] lg:w-[290px] snap-start">
          {isAddingColumn ? (
            // Built like the new-task editor (owner's pick, 2026-12-09): the
            // 16px card surface, 14px text, a real Cancel + Add section pair.
            <div className="bg-[var(--surface-card)] rounded-2xl border border-[var(--border-default)] p-3.5 space-y-3">
              <input
                ref={inputRef}
                value={newColumnTitle}
                onChange={(e) => setNewColumnTitle(e.target.value)}
                onKeyDown={handleKeyDown}
                onBlur={() => { if (!addingColumn) handleAddColumn() }}
                placeholder="Section name"
                aria-label="Section name"
                className="w-full text-body px-0 py-0 border-none focus:outline-none focus:ring-0 placeholder-[var(--text-faint)] bg-transparent text-[var(--text-primary)]"
              />
              <div className="flex items-center justify-end gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  // mousedown + preventDefault keeps the input from blurring
                  // first, which would save the section instead of cancelling.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setNewColumnTitle('')
                    setIsAddingColumn(false)
                  }}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onMouseDown={(e) => { e.preventDefault(); handleAddColumn() }}
                  disabled={addingColumn}
                >
                  {addingColumn ? 'Adding…' : 'Add section'}
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setIsAddingColumn(true)}>
              <Plus size={16} />
              Add section
            </Button>
          )}
        </div>
      </div>
      {/* The docked composer: in flow under the board, so cards scroll and
          cut off above it — nothing floats over them, nothing dims. It stays
          put while the inline card editor is open. Phones keep the bar
          clear of the home indicator. ComposerDock adds the hover grab bar
          that puts it away (and the handle that brings it back). */}
      <ComposerDock dockRef={composerRef}>
        {/* Keyed by board: what is typed, mentioned or attached belongs to
            this board and never follows you to the next one. */}
        <BoardComposer
          key={boardId}
          boardId={boardId}
          onOpenInstructions={onOpenInstructions}
          selectionSlot={<SelectionMenu boardId={boardId} />}
        />
      </ComposerDock>
      </div>

      {/* Deliberately no drop animation: the 2026-07-28 motion pass tried
          dnd-kit's default ~250ms settle and it was reverted by choice —
          instant placement feels better here. Don't re-enable casually. */}
      <DragOverlay dropAnimation={null}>
        {activeCardId && activeCard ? (
          <div className={`${isMobile ? 'scale-105 shadow-[var(--shadow-raised)]' : 'rotate-2'} opacity-90`}>
            <Card card={activeCard} onClick={() => {}} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
    </ColumnActions.Provider>
  )
}

// Phone-only tab row: one pill per column with its card count. Tapping a tab
// scrolls the strip to that column; swiping the strip moves the highlight
// (and keeps the highlighted tab in view when the row overflows).
//
// The column has no heading on a phone, so the selected tab carries a caret
// and tapping it again opens the column menu: Add task, Rename, WIP limit,
// Delete (owner pick B, 2026-12-13). The actions run in Column, which
// registers them through columnActions.js.
function ColumnTabs({ columns, scrollRef }) {
  const cards = useBoardStore((s) => s.cards)
  const reduced = useReducedMotion()
  const registry = useContext(ColumnActions)
  const [active, setActive] = useState(0)
  // The column whose menu is open. Swiping to another column closes it,
  // because the menu only opens on the selected tab.
  const [menuFor, setMenuFor] = useState(null)
  const run = (id, name) => {
    setMenuFor(null)
    registry?.get(id)?.call(name)
  }
  const tabsRef = useRef(null)

  const counts = useMemo(() => {
    const m = {}
    for (const c of Object.values(cards)) if (!c.archived) m[c.column_id] = (m[c.column_id] || 0) + 1
    return m
  }, [cards])

  // Which column is snapped: the child whose left edge sits nearest the
  // strip's scroll-padding line. The strip is `relative`, so offsetLeft is
  // measured against it.
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return undefined
    const onScroll = () => {
      const pad = parseFloat(getComputedStyle(el).scrollPaddingLeft) || 0
      let best = 0
      let bestD = Infinity
      ;[...el.children].slice(0, columns.length).forEach((k, i) => {
        const d = Math.abs(k.offsetLeft - pad - el.scrollLeft)
        if (d < bestD) { bestD = d; best = i }
      })
      setActive(best)
    }
    onScroll()
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [scrollRef, columns.length])

  useEffect(() => {
    const row = tabsRef.current
    const tab = row?.children[active]
    if (!row || !tab) return
    // Scroll the tab row only (never the page): bring the tab inside it.
    const left = tab.offsetLeft - 16
    const right = tab.offsetLeft + tab.offsetWidth - row.clientWidth + 16
    if (row.scrollLeft > left) row.scrollTo({ left, behavior: reduced ? 'auto' : 'smooth' })
    else if (row.scrollLeft < right) row.scrollTo({ left: right, behavior: reduced ? 'auto' : 'smooth' })
  }, [active, reduced])

  const go = (i) => {
    const el = scrollRef.current
    const k = el?.children[i]
    if (!k) return
    const pad = parseFloat(getComputedStyle(el).scrollPaddingLeft) || 0
    el.scrollTo({ left: k.offsetLeft - pad, behavior: reduced ? 'auto' : 'smooth' })
  }

  return (
    <div
      ref={tabsRef}
      role="tablist"
      aria-label="Columns"
      className="relative shrink-0 flex gap-1 overflow-x-auto -mx-4 px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {columns.map((col, i) => {
        const selected = i === active
        const count = counts[col.id] || 0
        const over = col.wip_limit && count > col.wip_limit
        const open = selected && menuFor === col.id
        return (
          // Every tab sits in a Menu, so the selected one keeps the same
          // button (and its focus) when the highlight moves. `portal` lets
          // the panel escape the row's sideways scroll; on a touch phone
          // the Menu is a bottom sheet anyway.
          <Menu
            key={col.id}
            className="shrink-0"
            open={open}
            onOpenChange={(o) => setMenuFor(o ? col.id : null)}
            placement="bottom-start"
            portal
            panelClassName="w-44"
            panel={
              <ColumnMenuItems
                wipLimit={col.wip_limit}
                onAdd={() => run(col.id, 'add')}
                onRename={() => run(col.id, 'rename')}
                onWip={() => run(col.id, 'wip')}
                onRemove={() => run(col.id, 'remove')}
              />
            }
          >
            <button
              type="button"
              role="tab"
              aria-selected={selected}
              aria-haspopup={selected ? 'menu' : undefined}
              aria-expanded={selected ? open : undefined}
              onClick={() => (selected ? setMenuFor(open ? null : col.id) : go(i))}
              className={`h-8 px-3 flex items-center gap-1 rounded-lg text-body font-[450] transition-colors duration-[var(--dur-hover)] ease-hover ${
                selected
                  ? 'bg-[var(--color-mauve-cream)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-raised)]'
              }`}
            >
              {col.title}{' '}
              <span className={over ? 'text-[var(--label-red-text)]' : 'text-[var(--text-muted)]'}>
                {count}{col.wip_limit ? `/${col.wip_limit}` : ''}
              </span>
              {selected && (
                <CaretDown size={16} className={`opacity-60 transition-transform duration-[var(--dur-toggle)] ${open ? 'rotate-180' : ''}`} />
              )}
            </button>
          </Menu>
        )
      })}
    </div>
  )
}
