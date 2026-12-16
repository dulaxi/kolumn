import { useState, useMemo, useCallback, useEffect, lazy, Suspense } from 'react'
import { Archive, ClockCounterClockwise, DotsThreeVertical, FolderSimple, Funnel, Ghost, PencilSimple, PushPin, Tag, Trash, X, Kanban, Rows } from '@phosphor-icons/react'
import { useBoardStore } from '../../store/boardStore'
import { useAuthStore } from '../../store/authStore'
import { useProjectsStore } from '../../store/projectsStore'
import PriorityFilter from './filters/PriorityFilter'
import AssigneeFilter from './filters/AssigneeFilter'
import LabelFilter from './filters/LabelFilter'
import DueFilter from './filters/DueFilter'
import SortFilter from './filters/SortFilter'
import ArchivedCardsPanel from './ArchivedCardsPanel'
import BoardActivityModal from './BoardActivityModal'
import Tooltip from '../ui/Tooltip'
import Button from '../ui/Button'
import Menu from '../ui/Menu'
import SegmentedControl from '../ui/SegmentedControl'
import ConfirmModal from './ConfirmModal'
import { boardMenuRows } from './boardMenuRows'
import { useSettingsStore } from '../../store/settingsStore'
import { pinnedBoardIds } from '../../store/pins'
import { TOOLBAR_ICON_BTN_GHOST, ROW_ICON_BTN } from '../../constants/buttonStyles'
import Presence from '../ui/presence'

const BoardShareModal = lazy(() => import('./BoardShareModal'))
const BoardDetailsModal = lazy(() => import('./BoardDetailsModal'))

// Each menu row's glyph and what selecting it does. Kept beside the component
// rather than inside boardMenuRows because icons and store writes are exactly
// what that module exists to stay free of — it decides which rows appear, this
// decides what they look like and do.
const BOARD_MENU_ACTIONS = {
  activity: { icon: () => <ClockCounterClockwise />, run: (h) => h.openActivity() },
  labels: { icon: () => <Tag />, run: (h) => h.manageLabels() },
  archived: { icon: () => <Archive />, run: (h) => h.openArchived() },
  ghost: { icon: (row) => <Ghost weight={row.armed ? 'fill' : 'regular'} />, run: (h) => h.toggleGhost() },
  details: { icon: () => <PencilSimple />, run: (h) => h.editDetails() },
  pin: { icon: (row) => <PushPin weight={row.label.startsWith('Unpin') ? 'fill' : 'regular'} />, run: (h) => h.togglePin() },
  archive: { icon: () => <Archive />, run: (h) => h.archiveBoard() },
  delete: { icon: () => <Trash />, run: (h) => h.deleteBoard() },
}

export default function BoardSelector({ filters, setFilters, sortBy, setSortBy, onManageLabels }) {
  const [showShareModal, setShowShareModal] = useState(false)
  const [boardMenuOpen, setBoardMenuOpen] = useState(false)
  const [showDetails, setShowDetails] = useState(false)
  const [confirmDeleteBoard, setConfirmDeleteBoard] = useState(false)

  // PLACEHOLDER — layout only, no behaviour yet. Dev-gated deliberately: a
  // control that does nothing is worse than no control for someone using the
  // app, and this exists so the styling can be judged in place. Delete the
  // import.meta.env.DEV guard on the render below when the two states are
  // decided; the options array is where they go.
  const [viewMode, setViewMode] = useState('board')

  const deleteBoard = useBoardStore((s) => s.deleteBoard)
  // Read the array, not isPinned(): a selector returning a function gives a
  // new reference every render. See selectors.js on referential stability.
  const pins = useSettingsStore((s) => s.pins)
  const togglePinStore = useSettingsStore((s) => s.togglePin)
  const [showFilters, setShowFilters] = useState(false)
  const [showActivity, setShowActivity] = useState(false)
  const [showArchived, setShowArchived] = useState(false)
  // The drawer keeps overflow hidden during the open/close animation so the
  // pills don't spill out, then unhides it once the drawer is fully open so
  // individual filter popovers can drop below the toolbar without being
  // clipped.
  const [drawerOverflowVisible, setDrawerOverflowVisible] = useState(false)

  useEffect(() => {
    if (showFilters) {
      const t = setTimeout(() => setDrawerOverflowVisible(true), 320)
      return () => clearTimeout(t)
    }
    setDrawerOverflowVisible(false)
  }, [showFilters])

  const boards = useBoardStore((s) => s.boards)
  const activeBoardId = useBoardStore((s) => s.activeBoardId)
  const isPinned = pinnedBoardIds(pins).includes(activeBoardId)
  // Ghost mode was its own toolbar button; it is a menu row now, so the
  // preference is read and written here instead.
  const ghostArmed = useSettingsStore((s) => !!s.ghostBoards[activeBoardId])
  const toggleGhostMode = useSettingsStore((s) => s.toggleGhostMode)
  const cards = useBoardStore((s) => s.cards)
  const columns = useBoardStore((s) => s.columns)
  const storeLabels = useBoardStore((s) => s.labels)
  const cardLabels = useBoardStore((s) => s.cardLabels)
  const unarchiveCard = useBoardStore((s) => s.unarchiveCard)
  const deleteCard = useBoardStore((s) => s.deleteCard)
  const fetchArchivedCount = useBoardStore((s) => s.fetchArchivedCount)
  const fetchArchivedCards = useBoardStore((s) => s.fetchArchivedCards)
  const archivedLoaded = useBoardStore((s) => s._loadedArchivedBoards.has(activeBoardId))
  const archivedCountRemote = useBoardStore((s) => s._archivedCounts[activeBoardId])
  const user = useAuthStore((s) => s.user)
  const projects = useProjectsStore((s) => s.projects)
  const setBoardProject = useBoardStore((s) => s.setBoardProject)
  const archiveBoardStore = useBoardStore((s) => s.archiveBoard)

  const activeBoard = boards[activeBoardId]
  const isOwner = activeBoard && user && activeBoard.owner_id === user.id
  const isRealBoard = !!activeBoardId && activeBoardId !== '__all__'
  // "Move to project" offers the projects you own and haven't archived.
  const movableProjects = useMemo(
    () => Object.values(projects)
      .filter((p) => user && p.ownerId === user.id && !p.archivedAt)
      .sort((a, b) => a.name.localeCompare(b.name)),
    [projects, user],
  )
  const moveToProject = (projectId) => {
    setBoardMenuOpen(false)
    if ((activeBoard?.project_id || null) !== (projectId || null)) setBoardProject(activeBoardId, projectId)
  }

  const boardCards = useMemo(() => {
    if (!isRealBoard) return []
    return Object.values(cards).filter((c) => c.board_id === activeBoardId && !c.archived)
  }, [cards, activeBoardId, isRealBoard])

  const archivedCards = useMemo(() => {
    if (!isRealBoard) return []
    return Object.values(cards).filter((c) => c.board_id === activeBoardId && c.archived)
  }, [cards, activeBoardId, isRealBoard])

  // Archived cards no longer ride the boot/cross-board load — they're fetched
  // on demand per board. Head-count them when a board is viewed (drives the
  // toggle's visibility + count); load the rows only when the view opens. Once
  // loaded, the store-derived archivedCards.length is authoritative (it also
  // reflects in-session archives); before that, fall back to the head count.
  useEffect(() => {
    if (isRealBoard) fetchArchivedCount(activeBoardId)
  }, [isRealBoard, activeBoardId, fetchArchivedCount])

  useEffect(() => {
    if (showArchived && isRealBoard) fetchArchivedCards(activeBoardId)
  }, [showArchived, isRealBoard, activeBoardId, fetchArchivedCards])

  const displayArchivedCount = archivedLoaded ? archivedCards.length : (archivedCountRemote ?? archivedCards.length)

  const uniqueAssignees = useMemo(() => {
    const names = new Set()
    boardCards.forEach((c) => {
      // Full multi-assignee list, same fallback as cardFilters' matcher —
      // assignee_name alone is only the FIRST assignee's mirror and drops
      // everyone else (members and free-text alike) from the options.
      const list = (c.assignees && c.assignees.length)
        ? c.assignees
        : (c.assignee_name ? [c.assignee_name] : [])
      list.forEach((n) => { if (n && n.trim()) names.add(n.trim()) })
    })
    return Array.from(names).sort()
  }, [boardCards])

  const uniqueLabels = useMemo(() => {
    // Labels live in the normalized store (labels map + cardLabels join) —
    // the legacy c.labels jsonb column is empty for store-managed labels,
    // which left this filter with no options. Same source the matcher uses
    // (Column enriches _labelTexts from cardLabels).
    const labelMap = new Map()
    boardCards.forEach((c) => {
      ;[...(cardLabels[c.id] || [])].forEach((lid) => {
        const l = storeLabels[lid]
        if (l?.text && !labelMap.has(l.text)) labelMap.set(l.text, l)
      })
    })
    return Array.from(labelMap.values()).sort((a, b) => a.text.localeCompare(b.text))
  }, [boardCards, cardLabels, storeLabels])

  const activeFilterCount =
    (filters?.priority?.length || 0) +
    (filters?.assignee ? 1 : 0) +
    (filters?.label?.length || 0) +
    (filters?.due ? 1 : 0)

  const clearFilters = useCallback(() => {
    setFilters({ priority: [], assignee: null, label: [], due: null })
  }, [setFilters])

  // One object so BOARD_MENU_ACTIONS can stay a module-level constant rather
  // than being rebuilt every render. Every row closes the menu first: these
  // open modals and panels, and leaving the menu up behind them stacks two
  // overlays.
  const handlers = useMemo(() => {
    const close = (fn) => () => { setBoardMenuOpen(false); fn() }
    return {
      openActivity: close(() => setShowActivity(true)),
      manageLabels: close(() => onManageLabels?.()),
      openArchived: close(() => setShowArchived(true)),
      // Ghost mode is the one row that does not lead anywhere, so the menu
      // stays open — ticking a checkbox and having the menu vanish under you
      // reads as an error.
      toggleGhost: () => toggleGhostMode(activeBoardId),
      editDetails: close(() => setShowDetails(true)),
      togglePin: close(() => togglePinStore('board', activeBoardId)),
      archiveBoard: close(() => archiveBoardStore(activeBoardId)),
      deleteBoard: close(() => setConfirmDeleteBoard(true)),
    }
  }, [onManageLabels, toggleGhostMode, togglePinStore, archiveBoardStore, activeBoardId])

  return (
    <>
      <div className="space-y-2">
        {/* Single row. The controls that change what you are LOOKING AT stay
            visible (sort, filter, view); everything that acts on the board
            itself is in the menu at the end. There is no longer a caret,
            because with activity, labels, archived cards and ghost mode moved
            into that menu there was nothing left worth hiding — and hiding
            filter and sort, the two controls used every session, behind an
            unlabelled handle was the wrong trade.

            When filters expand, the pills appear inline before the view
            switch so the existing buttons compact left rather than adding a
            second row (which would change the toolbar height and push the
            divider down). flex-wrap permits graceful wrapping only when
            truly out of room. */}
        {/* claude.ai's header controls at every size: bare 28px icons, 4px
            apart, Share last as the only labelled button (phones: bordered,
            and the view switch hidden). */}
        <div className="flex items-center gap-1 flex-wrap">
          {isRealBoard && <SortFilter sortBy={sortBy} setSortBy={setSortBy} />}

          {isRealBoard && (
            <Tooltip content="Filter">
              {/* The same toggle as Board details beside it: a ghost icon
                  Button, mauve-cream and a filled glyph while on. */}
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={activeFilterCount > 0 ? `Filter (${activeFilterCount} active)` : 'Filter'}
                aria-pressed={showFilters}
                onClick={() => setShowFilters(!showFilters)}
                className={`relative ${
                  showFilters || activeFilterCount > 0
                    ? 'bg-[var(--color-mauve-cream)] hover:bg-[var(--color-mauve-cream)]'
                    : ''
                }`}
              >
                <Funnel className="w-5 h-5" weight={showFilters || activeFilterCount > 0 ? 'fill' : 'regular'} />
                {activeFilterCount > 0 && (
                  // Dot (pick B): the active-filter chips beside it say which.
                  <span aria-hidden="true" className="absolute -top-px -right-px size-2 rounded-full bg-[var(--btn-primary-bg)] shadow-[0_0_0_2px_var(--surface-page)]" />
                )}
              </Button>
            </Tooltip>
          )}

          {/* Filter pills — drawer expansion. Pills live in a wrapper whose
              max-width animates from 0 → expanded. Because the wrapper is a
              flex child, the surrounding buttons (Share/Sort/Filter) glide
              left continuously as it grows — no separate animation needed.
              Overflow stays hidden during the transition (so pills don't
              spill out) and switches to visible once open, so the individual
              filter popovers can drop below without being clipped. */}
          {isRealBoard && (
            <div
              inert={!showFilters ? '' : undefined}
              aria-hidden={!showFilters || undefined}
              className={`inline-flex items-center gap-1 ${
                drawerOverflowVisible ? 'overflow-visible' : 'overflow-hidden'
              } ${showFilters ? 'max-w-[800px] opacity-100' : 'max-w-0 opacity-0'}`}
              style={{
                transition:
                  'max-width var(--dur-reveal) var(--ease-standard), opacity var(--dur-reveal-fade) var(--ease-fade) var(--dur-reveal-fade-delay)',
              }}
            >
              <PriorityFilter filters={filters} setFilters={setFilters} />
              <AssigneeFilter filters={filters} setFilters={setFilters} assignees={uniqueAssignees} />
              <LabelFilter filters={filters} setFilters={setFilters} labels={uniqueLabels} />
              <DueFilter filters={filters} setFilters={setFilters} />
              {/* Clear all — icon-only X button. When filters are active, the
                  icon takes the copper/destructive tint so the user reads it
                  as "live, click to clear." When idle, it stays faint and
                  inert-looking. */}
              <Tooltip content={activeFilterCount > 0 ? 'Clear all filters' : 'Close filters'}>
                <button
                  type="button"
                  onClick={() => {
                    if (activeFilterCount > 0) clearFilters()
                    else setShowFilters(false)
                  }}
                  aria-label={activeFilterCount > 0 ? 'Clear all filters' : 'Close filters'}
                  className={ROW_ICON_BTN}
                >
                  <X className="w-5 h-5" />
                </button>
              </Tooltip>
            </div>
          )}

          {isRealBoard && import.meta.env.DEV && (
            <div className="ml-auto max-sm:hidden">
              <SegmentedControl
                // The track defaults to --surface-hover, a shade darker than
                // every button beside it. Overridden here rather than in the
                // component: the marketing pages and Settings use it on plain
                // page backgrounds where the darker track is right.
                // Narrower than stock: px-3 is sized for text segments, and
                // these hold nothing but a 16px icon, so it padded them out to
                // 40px each. Scoped to this instance via the child selector
                // rather than changed in the component — Settings' theme
                // toggle is icon-only too and is not part of this row.
                className="!bg-[var(--surface-raised)] [&_[role=radio]]:!px-2"
                // Filled glyph on the selected half — the same treatment the
                // Filter button beside it gets when active: mauve wash, black
                // glyph, fill weight.
                fillSelectedIcon
                // Flush, so the selected pill is a 32px square like Sort,
                // Filter and the menu button rather than 28 inside a 32 track.
                // The pill is the only light object in the row, so it is what
                // the eye measures the square buttons against — inset, it made
                // all of them look 4px too tall.
                flush
                ariaLabel="View mode (placeholder)"
                options={[
                  { value: 'board', icon: <Kanban className="w-4 h-4" />, ariaLabel: 'Board' },
                  { value: 'alt', icon: <Rows className="w-4 h-4" />, ariaLabel: 'Alternate' },
                ]}
                value={viewMode}
                onChange={setViewMode}
              />
            </div>
          )}


          {/* Board actions. No longer owner-gated: this menu now carries
              Activity, label management, archived cards and the ghost-mode
              preference, all of which any member could reach when they were
              toolbar buttons. boardMenuRows decides who sees which rows; this
              only supplies each key's icon and handler. */}
          {isRealBoard && (
            <Menu
              open={boardMenuOpen}
              onOpenChange={setBoardMenuOpen}
              placement="bottom-end"
              portal
              panel={
                <>
                  {boardMenuRows({
                    isOwner,
                    archivedCount: displayArchivedCount,
                    ghostArmed,
                    isPinned,
                  }).map((row) => {
                    if (row.divider) return <Menu.Divider key={row.key} />
                    if (row.key === 'project') {
                      return (
                        <Menu.Sub key={row.key} label={row.label} icon={<FolderSimple />}>
                          <Menu.Item selected={!activeBoard?.project_id} onSelect={() => moveToProject(null)}>
                            No project
                          </Menu.Item>
                          {movableProjects.map((p) => (
                            <Menu.Item
                              key={p.id}
                              selected={activeBoard?.project_id === p.id}
                              onSelect={() => moveToProject(p.id)}
                            >
                              {p.name}
                            </Menu.Item>
                          ))}
                        </Menu.Sub>
                      )
                    }
                    const { icon, run } = BOARD_MENU_ACTIONS[row.key]
                    return (
                      <Menu.Item
                        key={row.key}
                        icon={icon(row)}
                        value={row.value}
                        checkbox={row.checkbox}
                        selected={row.selected}
                        destructive={row.destructive}
                        onSelect={() => run(handlers)}
                      >
                        {row.label}
                      </Menu.Item>
                    )
                  })}
                </>
              }
            >
              <button
                type="button"
                onClick={() => setBoardMenuOpen((v) => !v)}
                aria-label="Board actions"
                className={TOOLBAR_ICON_BTN_GHOST}
              >
                <DotsThreeVertical className="w-5 h-5" />
              </button>
            </Menu>
          )}

          {/* Share lives in the permanent frame rather than the collapsible
              cluster. It is the highest-value action in the row, and keeping
              it behind an unlabelled caret while a two-state view toggle
              stayed on screen had the priority backwards.

              Last in the row, after the board menu (claude.ai: bare icon
              buttons first, then the one labelled button at the end).

              Not owner-gated, unlike the menu beside it. Owner gets the full
              Share modal (invite + remove); a non-owner member gets the
              read-only Members modal. Same modal; isOwner drives the
              difference. */}
          {isRealBoard && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowShareModal(true)}
              className="ml-2 max-sm:ml-1 max-sm:bg-transparent max-sm:border max-sm:border-[var(--border-default)]"
            >
              {isOwner ? 'Share' : 'Members'}
            </Button>
          )}


        </div>

        <Presence value={showArchived}>
          {(_, shown) => (
            <ArchivedCardsPanel
              open={shown}
              archivedCards={archivedCards}
              columns={columns}
              onClose={() => setShowArchived(false)}
              onRestore={unarchiveCard}
              onDelete={deleteCard}
            />
          )}
        </Presence>
      </div>

      <Presence value={showShareModal && activeBoard}>
        {(board, shown) => (
          <Suspense fallback={null}>
            <BoardShareModal
              open={shown}
              board={board}
              onClose={() => setShowShareModal(false)}
            />
          </Suspense>
        )}
      </Presence>

      <Presence value={showDetails && activeBoard}>
        {(board, shown) => (
          <Suspense fallback={null}>
            <BoardDetailsModal open={shown} board={board} onClose={() => setShowDetails(false)} />
          </Suspense>
        )}
      </Presence>

      <Presence value={confirmDeleteBoard && activeBoard}>
        {(_, shown) => (
          <ConfirmModal
            open={shown}
            title="Delete board"
            message="This will permanently delete the board and all its tasks."
            onConfirm={() => { deleteBoard(activeBoardId); setConfirmDeleteBoard(false) }}
            onCancel={() => setConfirmDeleteBoard(false)}
          />
        )}
      </Presence>

      <Presence value={showActivity && isRealBoard}>
        {(_, shown) => (
          <BoardActivityModal open={shown} boardId={activeBoardId} onClose={() => setShowActivity(false)} />
        )}
      </Presence>
    </>
  )
}
