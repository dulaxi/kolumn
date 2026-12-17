import { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { SidebarSimple, SquaresFour } from '@phosphor-icons/react'
import { useBoardStore } from '../store/boardStore'
import { useProjectsStore } from '../store/projectsStore'
import { usePresenceStore } from '../store/presenceStore'
import { useAuthStore } from '../store/authStore'
import BoardSelector from '../components/board/BoardSelector'
import AgentBoardBadge from '../components/board/AgentBoardBadge'
import BoardPanel from '../components/board/BoardPanel'
import AgentSessionPanel from '../components/board/AgentSessionPanel'
import BoardSkeleton from '../components/board/BoardSkeleton'
import BoardView from '../components/board/BoardView'
import LabelManagerModal from '../components/board/LabelManagerModal'
import PresenceBar from '../components/board/PresenceBar'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import Skeleton from '../components/ui/Skeleton'
import Spinner from '../components/ui/Spinner'
import Tooltip from '../components/ui/Tooltip'
import { PageHeader } from '../components/layout/headerSlot'
import { triggerCreateBoard } from '../utils/createBoardEvent'
import { countFilteredCards } from '../utils/cardFilters'
import { announce } from '../utils/announce'
import Presence from '../components/ui/presence'

const CardDetailPanel = lazy(() => import('../components/board/CardDetailPanel'))

export default function BoardsPage() {
  const [editingCardId, setEditingCardId] = useState(null)
  const [inlineCardId, setInlineCardId] = useState(null)
  const [filters, setFilters] = useState({ priority: [], assignee: null, label: [], due: null })
  const [sortBy, setSortBy] = useState('manual')
  const [labelManagerOpen, setLabelManagerOpen] = useState(false)
  const activeBoardId = useBoardStore((s) => s.activeBoardId)
  const boards = useBoardStore((s) => s.boards)
  const boardsLoading = useBoardStore((s) => s.loading)
  const activeBoardName = useBoardStore((s) => s.boards[s.activeBoardId]?.name)
  const activeProjectId = useBoardStore((s) => s.boards[s.activeBoardId]?.project_id)
  const activeProject = useProjectsStore((s) => (activeProjectId ? s.projects[activeProjectId] : null))
  const setActiveBoard = useBoardStore((s) => s.setActiveBoard)
  const isRealBoard = !!activeBoardId && activeBoardId !== '__all__'

  // Filters, sort and open cards belong to one board: switching boards
  // starts clean, instead of filtering the next board by a label it doesn't
  // have or leaving the last board's card open over it. Reset during render
  // (not in an effect), so an open-card event for the new board that lands
  // right after the switch isn't cleared.
  const [stateBoardId, setStateBoardId] = useState(activeBoardId)
  if (stateBoardId !== activeBoardId) {
    setStateBoardId(activeBoardId)
    setFilters({ priority: [], assignee: null, label: [], due: null })
    setSortBy('manual')
    setEditingCardId(null)
    setInlineCardId(null)
  }

  // A filter change is read out with how many cards it leaves (audit A19):
  // the board re-renders silently otherwise. Not on a board switch, whose
  // reset above also changes the filters.
  const filtersKey = JSON.stringify(filters)
  const announcedFilters = useRef({ board: activeBoardId, key: filtersKey })
  useEffect(() => {
    const prev = announcedFilters.current
    announcedFilters.current = { board: activeBoardId, key: filtersKey }
    if (prev.board !== activeBoardId || prev.key === filtersKey || !isRealBoard) return
    const n = countFilteredCards(useBoardStore.getState(), activeBoardId, JSON.parse(filtersKey))
    announce(n === 1 ? '1 card shown' : `${n} cards shown`)
  }, [filtersKey, activeBoardId, isRealBoard])

  // URL state: ?board=<id> picks the board, ?panel=1 opens the board panel
  // and ?panel=session the agent session panel (a board an agent session
  // keeps), ?thread=<id> (owned by BoardPanel) peeks at one of its threads.
  const [searchParams, setSearchParams] = useSearchParams()
  const boardParam = searchParams.get('board')
  const panelParam = searchParams.get('panel')
  const activeSessionId = useBoardStore((s) => s.boards[s.activeBoardId]?.agent_session_id)
  const panel = !isRealBoard ? null
    : panelParam === '1' ? 'board'
      : panelParam === 'session' && activeSessionId ? 'session'
        : null

  // One effect decides which side is the source, so they can't ping-pong:
  // - URL → store when ?board= is new (first run, Back/Forward, a link) or
  //   has just become valid (boards arrived). A cold load lands boards, the
  //   localStorage-restored activeBoardId and loading:false in one set(), and
  //   a valid ?board= must win over that restored board.
  // - store → URL otherwise (a sidebar click), or when ?board= is missing or
  //   names a board you can't see. Switching boards drops ?thread=.
  const paramValid = boardParam === '__all__' || !!(boardParam && boards[boardParam])
  const lastSync = useRef({ param: undefined, valid: false })
  useEffect(() => {
    const prev = lastSync.current
    lastSync.current = { param: boardParam, valid: paramValid }
    // The live store value, not the render's: StrictMode re-runs this effect
    // on mount right after the first run switched the board, and the stale
    // render value would write the old board back.
    const live = useBoardStore.getState().activeBoardId
    if (boardsLoading || boardParam === live) return
    const urlEvent = prev.param !== boardParam || (paramValid && !prev.valid)
    if (urlEvent && paramValid) {
      setActiveBoard(boardParam)
      return
    }
    if (!live) return
    setSearchParams((p) => {
      const next = new URLSearchParams(p)
      next.set('board', live)
      next.delete('thread')
      return next
    }, { replace: true })
  }, [boardParam, paramValid, activeBoardId, boardsLoading, setActiveBoard, setSearchParams])

  // 'board' | 'session' | null. Only the board panel keeps ?thread=.
  const setPanel = useCallback((which) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (which === 'board') next.set('panel', '1')
      else if (which === 'session') { next.set('panel', 'session'); next.delete('thread') }
      else { next.delete('panel'); next.delete('thread') }
      return next
    }, { replace: true })
  }, [setSearchParams])

  const addCard = useBoardStore((s) => s.addCard)
  const columns = useBoardStore((s) => s.columns)

  // inlineCardId deliberately stays the ORIGINAL (possibly temp) id for the
  // whole editing session. Column matches it through _tempIdMap and the
  // editor resolves it internally — remapping it here re-keyed the editor
  // mid-typing (mount-animation blink, dropped draft state).

  // Listen for global events (search navigation, keyboard shortcuts)
  useEffect(() => {
    const openCard = (e) => setEditingCardId(e.detail.cardId)
    const closePanel = () => setEditingCardId(null)
    const newCard = async () => {
      if (!activeBoardId || activeBoardId === '__all__') return
      const firstCol = Object.values(columns)
        .filter((c) => c.board_id === activeBoardId)
        .sort((a, b) => a.position - b.position)[0]
      if (!firstCol) return
      const cardId = await addCard(activeBoardId, firstCol.id, { title: '' })
      if (cardId) setInlineCardId(cardId)
    }
    const openLabelManager = () => setLabelManagerOpen(true)
    window.addEventListener('kolumn:open-card', openCard)
    window.addEventListener('kolumn:close-panel', closePanel)
    window.addEventListener('kolumn:new-card', newCard)
    window.addEventListener('kolumn:open-label-manager', openLabelManager)
    return () => {
      window.removeEventListener('kolumn:open-card', openCard)
      window.removeEventListener('kolumn:close-panel', closePanel)
      window.removeEventListener('kolumn:new-card', newCard)
      window.removeEventListener('kolumn:open-label-manager', openLabelManager)
    }
  }, [activeBoardId, columns, addCard])

  const profile = useAuthStore((s) => s.profile)
  const joinBoard = usePresenceStore((s) => s.joinBoard)
  const leaveBoard = usePresenceStore((s) => s.leaveBoard)
  useEffect(() => {
    if (!profile?.id || !activeBoardId || activeBoardId === '__all__') { leaveBoard(); return }
    joinBoard(activeBoardId, {
      user_id: profile.id, name: profile.display_name || 'Someone',
      color: profile.color, icon: profile.icon,
    })
    return () => leaveBoard()
  }, [activeBoardId, profile?.id, profile?.display_name, profile?.color, profile?.icon, joinBoard, leaveBoard])

  const handleCardClick = useCallback((cardId) => {
    setInlineCardId(null)
    setEditingCardId(cardId)
  }, [])

  const handleCreateCard = useCallback((cardId) => {
    setEditingCardId(null)
    setInlineCardId(cardId)
  }, [])

  const handleInlineDone = useCallback(() => {
    setInlineCardId(null)
  }, [])

  return (
    <div
      className="h-full flex flex-col"
    >
      {/* Header — desktop: portaled into the 45px bar; mobile: inline here */}
      <PageHeader align="wide" mobileClassName="mb-3 shrink-0 flex items-center justify-between gap-2">
        <div className="flex items-end justify-between gap-3 min-w-0 flex-1">
          {boardsLoading ? (
            <Skeleton variant="line" width={176} height={28} className="min-w-0 flex-1 max-w-44 mb-1" />
          ) : (
            <div className="flex min-w-0 flex-1 items-center gap-2">
            <h1 className="font-heading font-[425] text-page-title tracking-tight text-[var(--text-primary)] truncate min-w-0">
              {isRealBoard && activeProject && (
                <Link to={`/projects/${activeProject.id}`} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-[var(--dur-hover)] ease-hover">
                  {activeProject.name}
                  {' / '}
                </Link>
              )}
              {activeBoardId === '__all__' ? 'All tasks' : (activeBoardName || 'Boards')}
            </h1>
            {isRealBoard && (
              <AgentBoardBadge
                boardId={activeBoardId}
                expanded={panel === 'session'}
                onOpen={() => setPanel(panel === 'session' ? null : 'session')}
                className="max-sm:hidden"
              />
            )}
            </div>
          )}
          <PresenceBar />
        </div>
        <div className="shrink-0 flex items-center gap-1">
          {isRealBoard && (
            <Tooltip content="Board details">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Board details"
                aria-pressed={panel === 'board'}
                onClick={() => setPanel(panel === 'board' ? null : 'board')}
                className={panel === 'board' ? 'bg-[var(--color-mauve-cream)] hover:bg-[var(--color-mauve-cream)]' : undefined}
              >
                <SidebarSimple size={20} weight={panel === 'board' ? 'fill' : 'regular'} className="-scale-x-100" />
              </Button>
            </Tooltip>
          )}
          <BoardSelector filters={filters} setFilters={setFilters} sortBy={sortBy} setSortBy={setSortBy} onManageLabels={() => setLabelManagerOpen(true)} />
        </div>
      </PageHeader>

      {/* Phones: the badge gets its own line, so the board name keeps its
          room and the badge never runs under the toolbar (owner, 2026-12-17). */}
      {isRealBoard && !boardsLoading && (
        <AgentBoardBadge
          boardId={activeBoardId}
          expanded={panel === 'session'}
          onOpen={() => setPanel(panel === 'session' ? null : 'session')}
          className="sm:hidden mb-3 self-start"
        />
      )}

      <div data-board-area className="flex-1 min-h-0 relative">
        {panel === 'board' && !boardsLoading && (
          <BoardPanel boardId={activeBoardId} onClose={() => setPanel(null)} />
        )}
        {panel === 'session' && !boardsLoading && (
          <AgentSessionPanel key={activeSessionId} sessionId={activeSessionId} onClose={() => setPanel(null)} />
        )}
        {boardsLoading ? (
          <BoardSkeleton />
        ) : activeBoardId && activeBoardId !== '__all__' ? (
          <BoardView
            boardId={activeBoardId}
            onOpenInstructions={() => setPanel('board')}
            onCardClick={handleCardClick}
            onCreateCard={handleCreateCard}
            inlineCardId={inlineCardId}
            onInlineDone={handleInlineDone}
            selectedCardId={editingCardId}
            filters={filters}
            sortBy={sortBy}
          />
        ) : Object.keys(boards).length === 0 ? (
          <EmptyState
            className="h-full"
            icon={SquaresFour}
            title="Create your first board"
            body="Organize tasks into columns that match your workflow."
            action={
              <Button onClick={() => triggerCreateBoard()}>
                <SquaresFour className="w-4 h-4" />
                New Board
              </Button>
            }
          />
        ) : (
          // Klay faces the sidebar and hops toward it (owner, 2026-12-12).
          <EmptyState
            className="h-full"
            klay="pick"
            klayLabel="Klay looking toward your boards"
            title="Select a board"
            body="Pick one from the sidebar to see its tasks."
          />
        )}
      </div>

      {editingCardId && (
        <Suspense fallback={<div className="fixed inset-0 z-40 grid items-center justify-items-center bg-[var(--overlay-backdrop)]"><Spinner /></div>}>
          <CardDetailPanel
            key={editingCardId}
            cardId={editingCardId}
            onClose={() => setEditingCardId(null)}
          />
        </Suspense>
      )}

      <Presence value={labelManagerOpen && activeBoardId !== '__all__' && activeBoardId}>
        {(boardId, shown) => (
          <LabelManagerModal
            // Clicking "3 cards" in the manager filters the board to that label
            // and closes — the count used to be a dead end.
            onFilterByLabel={(text) => setFilters((f) => ({ ...f, label: [text] }))}
            open={shown}
            onClose={() => setLabelManagerOpen(false)}
            boardId={boardId}
          />
        )}
      </Presence>
    </div>
  )
}
