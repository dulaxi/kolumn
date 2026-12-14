import { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import { nanoid } from 'nanoid'
import { DotsThree, Plus } from '@phosphor-icons/react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useBoardStore } from '../../store/boardStore'
import { useShallow } from 'zustand/react/shallow'
import SortableCard from './SortableCard'
import InlineCardEditor from './InlineCardEditor'
import GhostCard from './GhostCard'
import { interleaveGhosts, resolveGhostIndex } from '../../lib/moveGhosts'
import { filterCards } from '../../utils/cardFilters'
import InlineNotice from '../ui/InlineNotice'
import ConfirmModal from './ConfirmModal'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import Input from '../ui/Input'
import Menu from '../ui/Menu'
import { DIALOG_PANEL, DIALOG_TITLE, DIALOG_ACTIONS } from '../../constants/dialogStyles'
import { ROW_ICON_BTN } from '../../constants/buttonStyles'
import useScrollEdges from '../../hooks/useScrollEdges'
import { useRegisterColumnActions } from './columnActions'
import ColumnMenuItems from './ColumnMenuItems'
import Presence from '../ui/presence'

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 }

function sortCards(cards, sortBy) {
  if (!sortBy || sortBy === 'manual') return cards
  return [...cards].sort((a, b) => {
    if (sortBy === 'due_date') {
      if (!a.due_date && !b.due_date) return 0
      if (!a.due_date) return 1
      if (!b.due_date) return -1
      return a.due_date.localeCompare(b.due_date)
    }
    if (sortBy === 'priority') {
      return (PRIORITY_ORDER[a.priority] ?? 3) - (PRIORITY_ORDER[b.priority] ?? 3)
    }
    if (sortBy === 'created') {
      return (b.created_at || '').localeCompare(a.created_at || '')
    }
    if (sortBy === 'alpha') {
      return (a.title || '').localeCompare(b.title || '')
    }
    return 0
  })
}

export default function Column({ column, boardId, onCardClick, onCreateCard, onCompleteCard, inlineCardId, onInlineDone, selectedCardId, filters, sortBy, ghosts = [], ghostInfo }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [isRenaming, setIsRenaming] = useState(false)
  const [creating, setCreating] = useState(false)
  const [renameValue, setRenameValue] = useState(column.title)
  const [editingWip, setEditingWip] = useState(false)
  const [wipValue, setWipValue] = useState(column.wip_limit || '')
  const [visibleCount, setVisibleCount] = useState(20)

  useEffect(() => {
    setVisibleCount(20)
  }, [filters, sortBy])

  const renameRef = useRef(null)

  // Subscribe to ONLY this column's cards, via shallow equality: the component
  // re-renders when THIS column's card set/order changes, not when any card in
  // any column (or any other board) changes. Without this, every position
  // update during a drag re-rendered every column — O(columns × totalCards)
  // reconciliation per frame. The filter+sort still runs per store change, but
  // the expensive re-render of unaffected columns is skipped.
  const columnCards = useBoardStore(
    useShallow((s) =>
      Object.values(s.cards)
        .filter((c) => c.column_id === column.id && !c.archived)
        .sort((a, b) => a.position - b.position),
    ),
  )
  const cardLabels = useBoardStore((s) => s.cardLabels)
  const labels = useBoardStore((s) => s.labels)
  const tempIdMap = useBoardStore((s) => s._tempIdMap)
  const addCard = useBoardStore((s) => s.addCard)
  const renameColumn = useBoardStore((s) => s.renameColumn)
  const deleteColumn = useBoardStore((s) => s.deleteColumn)
  const updateColumnWipLimit = useBoardStore((s) => s.updateColumnWipLimit)

  const { setNodeRef: setDroppableRef } = useDroppable({ id: column.id })
  // Scroll-edge fades (pick 7): the list fades its top / bottom 20px while
  // cards sit past that edge, so a column says it scrolls without a bar.
  const [setEdgesRef, edges] = useScrollEdges()
  const setListRef = useCallback((node) => { setDroppableRef(node); setEdgesRef(node) }, [setDroppableRef, setEdgesRef])

  // Apply filters then sort (keep columnCards intact for DnD)
  const filteredCards = useMemo(() => {
    const enriched = columnCards.map((c) => ({
      ...c,
      _labelTexts: [...(cardLabels[c.id] || new Set())]
        .map((lid) => labels[lid]?.text)
        .filter(Boolean),
    }))
    return sortCards(filterCards(enriched, filters), sortBy)
  }, [columnCards, cardLabels, labels, filters, sortBy])

  const allCardIds = useMemo(() => columnCards.map((c) => c.id), [columnCards])
  const wipLimit = column.wip_limit
  const overWip = wipLimit && columnCards.length > wipLimit
  // Set when an add is refused for hitting the limit. Deliberately NOT shown
  // whenever the column happens to be full — the header already reads "3/3",
  // and being at the limit is the point of setting one, not a fault. What was
  // invisible is the refusal: a toast announced it once at the top of the
  // screen and vanished, so the next attempt failed for no visible reason.
  // Clears itself as soon as the count drops back under the limit.
  const [wipRefused, setWipRefused] = useState(false)
  const showWipNotice = wipRefused && wipLimit && columnCards.length >= wipLimit

  useEffect(() => {
    if (isRenaming && renameRef.current) {
      renameRef.current.focus()
      renameRef.current.select()
    }
  }, [isRenaming])

  const handleCreateCard = async (template) => {
    if (creating) return
    // Enforce WIP limit
    if (wipLimit && columnCards.length >= wipLimit) {
      setWipRefused(true)
      return
    }
    setWipRefused(false)
    setCreating(true)
    // No auto-assignment on create — leave assignees empty so users
    // explicitly choose. Templates can still seed labels/checklist/etc.
    const cardData = template
      ? {
          title: template.title || 'Untitled task',
          description: template.description || '',
          priority: template.priority || 'medium',
          labelSpecs: template.labels || [],
          checklist: (template.checklist || []).map((item) => ({ id: nanoid(), text: item.text, done: false })),
        }
      : { title: 'Untitled task' }
    try {
      const cardId = await addCard(boardId, column.id, cardData)
      if (onCreateCard && cardId) onCreateCard(cardId)
    } finally {
      setCreating(false)
    }
  }

  const startRename = () => {
    setMenuOpen(false)
    setIsRenaming(true)
    setRenameValue(column.title)
  }
  const startWip = () => {
    setMenuOpen(false)
    setEditingWip(true)
    setWipValue(column.wip_limit || '')
  }
  const startDelete = () => {
    setMenuOpen(false)
    if (columnCards.length > 0) {
      setConfirmDelete(true)
    } else {
      deleteColumn(boardId, column.id)
    }
  }
  // The phone tab row opens this column's menu (columnActions.js).
  useRegisterColumnActions(column.id, {
    add: () => handleCreateCard(),
    rename: startRename,
    wip: startWip,
    remove: startDelete,
  })

  const handleRename = () => {
    const trimmed = renameValue.trim()
    if (trimmed && trimmed !== column.title) {
      renameColumn(boardId, column.id, trimmed)
    }
    setIsRenaming(false)
  }

  const handleRenameKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleRename()
    } else if (e.key === 'Escape') {
      setRenameValue(column.title)
      setIsRenaming(false)
    }
  }

  return (
    // Over-WIP signals stay layout-neutral: the count chip turns honey but
    // the column never changes size, padding, or position. On phones the
    // column is full width (page padding aside) — one per screen, picked
    // from the tab row in BoardView.
    // A named region per column, so a screen reader can jump column to
    // column (audit A13).
    <div role="region" aria-label={column.title} className="flex flex-col w-[calc(100vw-2rem)] sm:w-[260px] lg:w-[290px] shrink-0 snap-start">
      {/* Header. Hidden on phones (< 640px, the same line as BoardView's
          isMobile): the tab row above already names the column and its count,
          and the selected tab opens this menu (owner pick B, 2026-12-13). It
          comes back while renaming, to hold the name field. */}
      <div className={`${isRenaming ? 'flex' : 'hidden sm:flex'} items-center justify-between px-0.5 pb-3`}>
        <div className="flex items-baseline gap-2">
          {isRenaming ? (
            <input
              ref={renameRef}
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onKeyDown={handleRenameKeyDown}
              onBlur={handleRename}
              aria-label="Section name"
              className="flex-1 min-w-0 mr-2 text-body font-semibold px-1.5 py-0.5 rounded-md bg-[var(--surface-card)] border border-[var(--border-default)] focus:outline-none focus:border-[var(--border-focus)]"
            />
          ) : (
            // h2 under the board's h1 (audit A18); the class sets the size.
            <h2 className="text-body font-semibold text-[var(--text-primary)]">
              {column.title}
            </h2>
          )}
          {/* Over WIP: same badge recipe as the sidebar Upgrade pill, in red */}
          <span
            className={
              overWip
                ? 'shrink-0 px-1.5 py-px rounded-full border border-[var(--border-default)] font-mono text-micro text-[var(--label-red-text)]'
                : 'text-caption tabular-nums text-[var(--text-muted)]'
            }
          >
            {columnCards.length}{wipLimit ? `/${wipLimit}` : ''}
          </span>
        </div>
        <div className={`${isRenaming ? 'hidden sm:flex' : 'flex'} items-center`}>
          <button
            type="button"
            onClick={() => handleCreateCard()}
            disabled={creating}
            aria-label="Add task"
            className={`${ROW_ICON_BTN} disabled:opacity-40`}
          >
            <Plus />
          </button>
          <Menu
            open={menuOpen}
            onOpenChange={setMenuOpen}
            placement="bottom-end"
            panelClassName="w-44"
            panel={
              <ColumnMenuItems
                wipLimit={wipLimit}
                onRename={startRename}
                onWip={startWip}
                onRemove={startDelete}
              />
            }
          >
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Column options"
              className={ROW_ICON_BTN}
            >
              <DotsThree />
            </button>
          </Menu>
        </div>
      </div>

      {showWipNotice && (
        <InlineNotice
          variant="warn"
          className="mb-2"
          onDismiss={() => setWipRefused(false)}
        >
          At its limit of {wipLimit}. Move something on before adding more.
        </InlineNotice>
      )}

      {/* Cards list */}
      <div
        ref={setListRef}
        data-fade-top={edges.top ? '' : undefined}
        data-fade-bottom={edges.bottom ? '' : undefined}
        /* -mr-2 pr-2: the scroll container reaches 8px past the column's
           right edge and pads its content back by the same 8px, so the cards
           keep the column's full width while the scrollbar rides in the
           overhang — out in the gap between columns rather than on top of a
           card. Same trick BoardActivityModal uses (-mx-2 px-2).

           It overhangs 10px on BOTH sides (2026-12-09): a scroll box clips
           its children, so the raised new-task editor's shadow was sliced
           flat on the left. 10 + 10 is exactly the 20px column gap, so two
           lists never overlap and steal each other's drops.

           This is what scrollbar-gutter alone could not do: macOS overlay
           scrollbars take no layout space, so there is no gutter to reserve
           and the bar simply floats over whatever is beneath it. The gutter
           stays for classic scrollbars on Windows and Linux, where it stops
           the list shifting sideways the moment it becomes scrollable. */
        className="scroll-fade flex-1 overflow-y-auto subtle-scrollbar [scrollbar-gutter:stable] -mx-2.5 px-2.5 pb-2 space-y-2 min-h-[80px]"
      >
        <SortableContext
          items={allCardIds}
          strategy={verticalListSortingStrategy}
        >
          {(() => {
            const renderList = filteredCards.slice(0, visibleCount)
            const renderedPositions = renderList.map((c) => c.position)
            const adjustedGhosts = ghosts.map((g) => ({
              ...g,
              position: resolveGhostIndex(renderedPositions, g.position),
              approximate: g.approximate || g.floating || (sortBy && sortBy !== 'manual'),
            }))
            return interleaveGhosts(renderList.map((c) => c.id), adjustedGhosts)
          })().map((node, idx) => {
            if (node.type === 'ghost') {
              return ghostInfo ? (
                <GhostCard
                  key={`ghost-${idx}`}
                  card={ghostInfo.card}
                  moverName={ghostInfo.moverName}
                  moverColor={ghostInfo.moverColor}
                  moverIcon={ghostInfo.moverIcon}
                  movedAt={ghostInfo.movedAt}
                />
              ) : null
            }
            const card = filteredCards.find((c) => c.id === node.id)
            if (!card) return null
            // Match inline card by direct ID or via temp→real ID map
            const isInline = card.id === inlineCardId || (inlineCardId && tempIdMap?.[inlineCardId] === card.id)
            return isInline ? (
              // Keyed by the session's original id, NOT card.id: the backend
              // confirm swaps temp→real card ids, and a card.id key would
              // remount the editor mid-typing (replays the mount animation as
              // a blink, drops pendingLabels). The editor resolves temp ids
              // itself via _tempIdMap.
              <InlineCardEditor key={inlineCardId} cardId={inlineCardId} onDone={onInlineDone} />
            ) : (
              <SortableCard key={card.id} card={card} onClick={onCardClick} onComplete={onCompleteCard} isSelected={card.id === selectedCardId} />
            )
          })}
        </SortableContext>
        {filteredCards.length > visibleCount && (
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + 20)}
            className="w-full py-1.5 text-caption font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)] rounded-lg transition-colors duration-[var(--dur-hover)] ease-hover"
          >
            Show {Math.min(filteredCards.length - visibleCount, 20)} more ({filteredCards.length - visibleCount} remaining)
          </button>
        )}
      </div>

      <Presence value={confirmDelete}>
        {(_, shown) => (
          <ConfirmModal
            open={shown}
            title={`Delete "${column.title}"`}
            message={`This section has ${columnCards.length} task(s) that will be permanently deleted.`}
            onConfirm={() => {
              setConfirmDelete(false)
              deleteColumn(boardId, column.id)
            }}
            onCancel={() => setConfirmDelete(false)}
          />
        )}
      </Presence>

      <Modal
        open={editingWip}
        onClose={() => setEditingWip(false)}
        contentClassName="flex items-center justify-center"
      >
        <div className={`${DIALOG_PANEL} w-full max-w-xs mx-4 p-6`}>
            <h3 className={`${DIALOG_TITLE} mb-1`}>WIP limit</h3>
            <p className="text-body text-[var(--text-secondary)] mb-4">Maximum number of tasks in "{column.title}". Leave empty for no limit.</p>
            <Input
              type="number"
              min="0"
              value={wipValue}
              onChange={(e) => setWipValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  updateColumnWipLimit(column.id, parseInt(wipValue) || null)
                  setEditingWip(false)
                }
              }}
              autoFocus
              placeholder="No limit"
              aria-label="WIP limit"
              variant="filled"
              className="mb-6"
            />
            <div className={DIALOG_ACTIONS}>
              <Button variant="secondary" size="sm" onClick={() => setEditingWip(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  updateColumnWipLimit(column.id, parseInt(wipValue) || null)
                  setEditingWip(false)
                }}
              >
                Save
              </Button>
            </div>
          </div>
      </Modal>
    </div>
  )
}
