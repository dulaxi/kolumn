import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useState, useEffect, useRef, useMemo } from 'react'

import { useSettingsStore } from '../../store/settingsStore'
import { pinnedBoardIds, visiblePins } from '../../store/pins'
import { useBoardStore } from '../../store/boardStore'
import { useAuthStore } from '../../store/authStore'
import { useIsDesktop, useMediaQuery } from '../../hooks/useMediaQuery'
import { useBoardSharingStore } from '../../store/boardSharingStore'
import { useWorkspacesStore } from '../../store/workspacesStore'
import { Plus, SlidersHorizontal, CaretLeft, X, Archive } from '@phosphor-icons/react'
import ConfirmModal from '../board/ConfirmModal'
import SidebarNav from './SidebarNav'
import InlineErrorBoundary from '../InlineErrorBoundary'
import { SidebarListError } from './SidebarFallback'
import SidebarBoardItem from './SidebarBoardItem'
import SidebarProjectItem from './SidebarProjectItem'
import { selectedRow } from './sidebarSelection'
import { useProjectsStore } from '../../store/projectsStore'
import SidebarBottom from './SidebarBottom'
import SidebarChecklist from './SidebarChecklist'
import DynamicIcon from '../board/DynamicIcon'
import Tooltip from '../ui/Tooltip'
import KolumnLogo from './KolumnLogo'
import KolumnLockup from './KolumnLockup'
import { triggerCreateBoard } from '../../utils/createBoardEvent'

// Both icon buttons in a section heading — the plus and the sort/filter menu —
// share this exactly. One string, so they cannot drift apart.
// claude.ai sidebar heading buttons (24px, 6px radius) — the same box as a
// sidebar row's own buttons.
const SECTION_ICON_BTN = SIDEBAR_ICON_BTN
import Menu from '../ui/Menu'
import FilterPill from '../ui/FilterPill'
import { arrangeBoards } from './boardListOrder'
import SidebarEmptyLine from './SidebarEmptyLine'
import ArchivedBoardsDialog from './ArchivedBoardsDialog'
import { nextFocusTarget } from '../../utils/focusAfterRemove'
import { ICON_BTN, SIDEBAR_ICON_BTN, ROW_OPEN_RING } from '../../constants/buttonStyles'
import Presence from '../ui/presence'

function SectionHeader({ label, collapsed, onToggle, onPlusClick, plusTitle, menu }) {
  // No Tooltip on the row itself: the hover-revealed "Show/Hide" text IS the
  // affordance, and a row-level tooltip would nest around the plus button's
  // tooltip (double bubble, mis-anchored over the full row width).
  //
  // The row takes the click anywhere on it; the keyboard and screen readers
  // get a real toggle button (the label) with the plus and menu as its
  // siblings, never nested inside a role="button". Its name is the section
  // ("Boards") and aria-expanded says whether it is open — a name that
  // flipped Show/Hide read as "Hide Boards, expanded". The button's click
  // bubbles to the row, and the row draws its focus ring (ROW_OPEN_RING).
  return (
    <div
      onClick={onToggle}
      // claude.ai section heading (2026-12-07): 12px, 10px indent; 28px tall
      // like claude.ai's (measured 2026-12-08). 2026-12-10 (pick 28): w520,
      // 60% ink, 20px line and 12px above, so groups get more air.
      className={`flex w-full h-7 items-center justify-between gap-2 pl-2.5 pr-1 mt-3 mb-px rounded-lg group/sec cursor-pointer select-none ${ROW_OPEN_RING}`}
    >
      {/* flex-1 so the label can grow into the free space and therefore
          overflow: on a shrink-wrapped box the fade would land on the text and
          dim even short labels. Two of this component's three call sites pass
          fixed strings ("Boards", "Shared with me") that never reach the fade;
          the third passes a workspace name, which can be any length. */}
      <button
        type="button"
        data-row-open=""
        aria-expanded={!collapsed}
        className="text-caption leading-5 font-[520] text-[var(--text-section-label)] flex-1 min-w-0 fade-out-right text-left cursor-pointer outline-none"
      >
        {label}
      </button>
      <span className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
        <span aria-hidden="true" className="text-caption text-[var(--text-secondary)] opacity-0 group-hover/sec:opacity-100 group-has-[[data-row-open]:focus-visible]/sec:opacity-100 transition-opacity">
          {collapsed ? 'Show' : 'Hide'}
        </span>

        {/* Both slots are reserved in every heading, even when a section has
            nothing to put in them. Only the Boards section has a menu, and
            without a placeholder its plus would sit one slot left of every
            other section's plus — the pluses would not line up down the
            sidebar. Empty slots are invisible; a broken column is not. */}
        <span className="size-6 flex items-center justify-center shrink-0">
          {/* left placement keeps the bubble inside the sidebar — the nav's
              overflow-y-auto clips anything that crosses its right edge */}
          {onPlusClick && (
            <Tooltip content={plusTitle} placement="left">
              <button
                type="button"
                aria-label={plusTitle}
                onClick={(e) => { e.stopPropagation(); onPlusClick() }}
                className={SECTION_ICON_BTN}
              >
                {/* 16px, not 20: a 20px glyph outweighed the 12px heading it
                    sits beside. */}
                <Plus size={16} />
              </button>
            </Tooltip>
          )}
        </span>
        {/* Supplied by the caller so this heading stays presentational — it has
            no idea what the menu contains. The click guard on the group stops
            opening it from also collapsing the section. */}
        <span className="size-6 flex items-center justify-center shrink-0">{menu}</span>
      </span>
    </div>
  )
}

// Calls its child function during its own render, so the lists below are
// evaluated inside the error boundary rather than in Sidebar's render
// (a boundary only catches errors thrown by components rendered under it).
function RenderInside({ children }) {
  return children()
}

export default function Sidebar() {
  // Workspace nav badge counts both kinds of pending invitations:
  // workspace invites (handled on the Workspace page) AND board invites
  // (now surfaced in the workspace sub-sidebar's "Shared with me"
  // section). The notification bell shows the same items, so the badges
  // intentionally agree.
  const workspaceInvitationCount = useWorkspacesStore((s) => s.invitations.length)
  const boardInvitationCount = useBoardSharingStore((s) => s.invitations.length)
  const invitationCount = workspaceInvitationCount + boardInvitationCount
  const collapsed = useSettingsStore((s) => s.sidebarCollapsed)
  const toggle = useSettingsStore((s) => s.toggleSidebar)
  const setSidebarCollapsed = useSettingsStore((s) => s.setSidebarCollapsed)
  const mobileMenuOpen = useSettingsStore((s) => s.mobileMenuOpen)
  const closeMobileMenu = useSettingsStore((s) => s.closeMobileMenu)
  const toggleWorkspaceSidebar = useSettingsStore((s) => s.toggleWorkspaceSidebar)
  const workspaceSidebarOpen = useSettingsStore((s) => s.workspaceSidebarOpen)
  const isDesktop = useIsDesktop()
  const isWide = useMediaQuery('(min-width: 1280px)')

  // Auto-collapse only on the WIDE → NARROW transition (1280px boundary).
  // Previously this fired on every mount and overrode the persisted user
  // choice on every reload. prevIsWide tracks the last-seen value so the
  // initial mount is a no-op (persisted state wins). The opposite
  // transition (narrow → wide) does NOT auto-expand — user's pinned
  // choice survives until they toggle manually.
  const prevIsWide = useRef(isWide)
  useEffect(() => {
    if (!isDesktop || workspaceSidebarOpen) {
      prevIsWide.current = isWide
      return
    }
    if (prevIsWide.current && !isWide) {
      setSidebarCollapsed(true)
    }
    prevIsWide.current = isWide
  }, [isDesktop, isWide, workspaceSidebarOpen, setSidebarCollapsed])

  // The phone drawer manages focus like a dialog (audit A12): opening it
  // moves focus to its first control (the ✕), closing it returns focus to
  // whatever opened it (the header's menu button). AppLayout makes the page
  // behind it inert meanwhile. A mouse or finger open moves focus without a
  // ring (programmatic focus after a pointer press isn't :focus-visible).
  const asideRef = useRef(null)
  const drawerOpen = !isDesktop && mobileMenuOpen
  useEffect(() => {
    if (!drawerOpen) return undefined
    const opener = document.activeElement
    const aside = asideRef.current
    // The drawer's visibility transitions in, and it is still `hidden` on
    // the first frame, where focus() is refused: retry a few frames.
    let raf = 0
    let tries = 0
    const focusFirst = () => {
      const target = aside?.querySelector('button, a[href], [tabindex]:not([tabindex="-1"])')
      target?.focus()
      if (target && document.activeElement !== target && ++tries < 10) raf = requestAnimationFrame(focusFirst)
    }
    raf = requestAnimationFrame(focusFirst)
    return () => {
      cancelAnimationFrame(raf)
      const active = document.activeElement
      const focusLeftWithDrawer = !active || active === document.body || aside?.contains(active)
      if (focusLeftWithDrawer && opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [drawerOpen])

  // While mobile drawer is open: lock body scroll + Escape closes
  useEffect(() => {
    if (isDesktop || !mobileMenuOpen) return
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e) => { if (e.key === 'Escape') closeMobileMenu() }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = originalOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isDesktop, mobileMenuOpen, closeMobileMenu])

  const user = useAuthStore((s) => s.user)
  const allBoards = useBoardStore((s) => s.boards)
  // Until boards arrive every section is empty; don't call it "Nothing here yet".
  const boardsLoading = useBoardStore((s) => s.loading)
  const activeBoardId = useBoardStore((s) => s.activeBoardId)
  const setActiveBoard = useBoardStore((s) => s.setActiveBoard)
  const deleteBoard = useBoardStore((s) => s.deleteBoard)
  const renameBoard = useBoardStore((s) => s.renameBoard)
  const updateBoardIcon = useBoardStore((s) => s.updateBoardIcon)
  const archiveBoard = useBoardStore((s) => s.archiveBoard)
  const restoreBoard = useBoardStore((s) => s.restoreBoard)
  const deleteArchivedBoard = useBoardStore((s) => s.deleteArchivedBoard)
  const setBoardProject = useBoardStore((s) => s.setBoardProject)
  const archivedBoardMap = useBoardStore((s) => s.archivedBoards)
  const [archivedOpen, setArchivedOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  const sharedBoards = useBoardSharingStore((s) => s.sharedBoards)
  const leaveBoard = useBoardSharingStore((s) => s.leaveBoard)
  const [iconPickerBoardId, setIconPickerBoardId] = useState(null)
  const [renamingBoardId, setRenamingBoardId] = useState(null)
  const [renameValue, setRenameValue] = useState('')
  const [confirmDeleteBoardId, setConfirmDeleteBoardId] = useState(null)
  // Where focus goes once a confirmed delete removes the row (audit A22):
  // the next board, else the previous, else the section's toggle. Picked on
  // the delete click, used on confirm.
  const deleteFocusRef = useRef(null)
  const [confirmLeaveBoardId, setConfirmLeaveBoardId] = useState(null)
  const [confirmDeleteProjectId, setConfirmDeleteProjectId] = useState(null)

  // "Boards" section = personal boards only (owned by me, not tied to a workspace).
  // Workspace boards live under the Spaces section below.
  const workspaces = useWorkspacesStore((s) => s.workspaces)
  // Sidebar-list filter, driven by WorkspaceDropdown:
  //   null         = All workspaces (default, aggregate — every section renders)
  //   'personal'   = Personal only (personal boards + shared, no Spaces)
  //   <uuid>       = that single workspace
  const activeWorkspaceId = useWorkspacesStore((s) => s.activeWorkspaceId)
  const collapsedSpaces = useSettingsStore((s) => s.collapsedSpaces)
  const toggleSpaceCollapsed = useSettingsStore((s) => s.toggleSpaceCollapsed)
  const boardsCollapsed = useSettingsStore((s) => s.boardsCollapsed)
  const toggleBoardsCollapsed = useSettingsStore((s) => s.toggleBoardsCollapsed)
  const sharedBoardsCollapsed = useSettingsStore((s) => s.sharedBoardsCollapsed)
  const toggleSharedBoardsCollapsed = useSettingsStore((s) => s.toggleSharedBoardsCollapsed)
  // A pinned board shows only in the Pinned section — see boardListOrder.js
  // for the rules. Pins live in settingsStore and are local: a pin is
  // per-device and does not follow you to another browser. That is the trade
  // for needing no schema change. Select the stable array, derive ids below.
  const pins = useSettingsStore((s) => s.pins)
  const pinnedIds = useMemo(() => pinnedBoardIds(pins), [pins])

  const togglePin = useSettingsStore((s) => s.togglePin)
  const projects = useProjectsStore((s) => s.projects)
  const archiveProject = useProjectsStore((s) => s.archiveProject)
  const deleteProject = useProjectsStore((s) => s.deleteProject)
  // "Move to project" offers the projects you own and haven't archived, as
  // the board's own ⋮ menu does (BoardSelector).
  const movableProjects = useMemo(
    () => Object.values(projects)
      .filter((p) => user && p.ownerId === user.id && !p.archivedAt)
      .sort((a, b) => a.name.localeCompare(b.name)),
    [projects, user],
  )
  // The Archived boards dialog lists only boards you own: only the owner can
  // restore or delete one.
  const archivedBoards = useMemo(
    () => Object.values(archivedBoardMap || {})
      .filter((b) => b.owner_id === user?.id)
      .sort((a, b) => (b.archived_at || '').localeCompare(a.archived_at || '')),
    [archivedBoardMap, user?.id],
  )
  const [pinnedCollapsed, setPinnedCollapsed] = useState(false)
  const shownPins = useMemo(() => visiblePins(pins, { projects, boards: allBoards }), [pins, projects, allBoards])
  const selection = selectedRow({ pathname: location.pathname, search: location.search, activeBoardId, pins: shownPins })

  const boardSort = useSettingsStore((s) => s.boardSort)
  const setBoardSort = useSettingsStore((s) => s.setBoardSort)

  // Before pinned boards leave it: an empty list with boards here means
  // they are all pinned, not that the section has none.
  const personalAll = useMemo(
    () => Object.values(allBoards).filter((b) => b.owner_id === user?.id && !b.workspace_id),
    [allBoards, user?.id],
  )
  const personalBoards = useMemo(
    () => arrangeBoards(personalAll, { sort: boardSort, pinned: pinnedIds }),
    [personalAll, boardSort, pinnedIds],
  )
  // The sharing store fetches its own copy, so leave out archived ones here.
  const sharedUnpinned = useMemo(
    () => sharedBoards.filter((b) => !pinnedIds.includes(b.id) && !b.archived_at && !archivedBoardMap?.[b.id]),
    [sharedBoards, pinnedIds, archivedBoardMap],
  )

  // Two levels, like the reference: the top panel is a list of settings
  // showing their current value, and picking one drills into its options.
  // Kolumn's Menu has no true submenus, so the panel swaps its contents in
  // place and offers a way back — which reads the same and costs no new
  // overlay machinery.
  const [menuPane, setMenuPane] = useState(null)

  const SORT_LABELS = { name: 'Name', created: 'Recently created' }

  // One sort setting for every section (owner's call 2026-12-09): each
  // workspace heading gets the same menu as Boards, and changing it in any
  // heading reorders them all. Only the tooltip names the section.
  const boardListMenu = (sectionName = 'boards') => (
    <FilterPill
      triggerClassName={`${SECTION_ICON_BTN}${boardSort !== 'name' ? ' text-[var(--text-primary)]' : ''}`}
      // portal, like the board's ⋮: the sidebar nav is overflow-y-auto and
      // would otherwise clip this panel at its right edge.
      portal
      icon={<SlidersHorizontal size={16} />}
      tooltip={`Sort ${sectionName}`}
      active={boardSort !== 'name'}
      // Reset to the top level on close, or reopening lands mid-drill.
      onOpenChange={(open) => { if (!open) setMenuPane(null) }}
    >
      {menuPane === null && (
        <>
          <Menu.Item value={SORT_LABELS[boardSort]} chevron onSelect={() => setMenuPane('sort')}>
            Sort by
          </Menu.Item>
          {/* Where archived boards come back from; only once there are some. */}
          {archivedBoards.length > 0 && (
            <>
              <Menu.Divider />
              <Menu.Item icon={<Archive />} value={String(archivedBoards.length)} onSelect={() => setArchivedOpen(true)}>
                Archived boards
              </Menu.Item>
            </>
          )}
        </>
      )}

      {menuPane === 'sort' && (
        <>
          <Menu.Item icon={<CaretLeft />} onSelect={() => setMenuPane(null)}>
            Sort by
          </Menu.Item>
          <Menu.Divider />
          {Object.entries(SORT_LABELS).map(([value, label]) => (
            <Menu.Item
              key={value}
              selected={boardSort === value}
              onSelect={() => { setBoardSort(value); setMenuPane(null) }}
            >
              {label}
            </Menu.Item>
          ))}
        </>
      )}
    </FilterPill>
  )
  // null = All (every section), 'personal' = Personal + Shared only, uuid = that workspace only.
  const isAll = activeWorkspaceId === null
  const isPersonal = activeWorkspaceId === 'personal'
  const workspaceList = isAll
    ? Object.values(workspaces)
    : isPersonal
      ? []
      : Object.values(workspaces).filter((ws) => ws.id === activeWorkspaceId)
  const showPersonalBoards = isAll || isPersonal
  const showSharedBoards = isAll || isPersonal

  const isBoardsActive = location.pathname.startsWith('/boards')

  const handleSelectBoard = (boardId) => {
    setActiveBoard(boardId)
    navigate('/boards')
    closeMobileMenu()
  }

  const handleStartRename = (board) => {
    setRenamingBoardId(board.id)
    setRenameValue(board.name)
  }

  const commitRename = () => {
    const trimmed = renameValue.trim()
    if (trimmed && renamingBoardId) renameBoard(renamingBoardId, trimmed)
    setRenamingBoardId(null)
  }

  const cancelRename = () => setRenamingBoardId(null)

  // Per-row prop-builder so each row gets the right rename / icon-picker context
  const itemPropsFor = (board, { editable, deletable, leavable = false }) => ({
    board,
    active: selection?.kind === 'board' && selection.id === board.id,
    pinned: pinnedIds.includes(board.id),
    editable,
    deletable,
    leavable,
    onSelect: handleSelectBoard,
    onTogglePin: (id) => togglePin('board', id),
    onArchive: archiveBoard,
    projects: movableProjects,
    onMoveToProject: setBoardProject,
    onUpdateIcon: updateBoardIcon,
    onDelete: (id, control) => {
      deleteFocusRef.current = nextFocusTarget(control, {
        match: '[data-row-open]',
        fallback: () => control?.closest('[data-row]')?.parentElement?.previousElementSibling?.querySelector('[data-row-open]'),
      })
      setConfirmDeleteBoardId(id)
    },
    onLeave: (id) => setConfirmLeaveBoardId(id),
    iconPickerOpen: iconPickerBoardId === board.id,
    onToggleIconPicker: (id) => setIconPickerBoardId(id ?? null),
    renaming: renamingBoardId === board.id,
    renameValue,
    onRenameChange: setRenameValue,
    onCommitRename: commitRename,
    onCancelRename: cancelRename,
    onStartRename: handleStartRename,
  })

  const showCollapsed = isDesktop && collapsed

  return (
    <>
      {/* claude.ai drawer (2026-12-07): under 640px it is full width, so
          nothing shows behind it; 640–700 it is 288px and floats with a
          shadow and NO dimming — this invisible layer only catches the
          tap-outside that closes it. */}
      {!isDesktop && mobileMenuOpen && (
        <div className="fixed inset-0 z-30" onClick={closeMobileMenu} aria-hidden="true" />
      )}
      <aside
        ref={asideRef}
        aria-label="Sidebar"
        className={`fixed top-0 left-0 h-dvh bg-[var(--surface-sidebar)] flex flex-col z-40 ${
          isDesktop
            ? `border-r border-[var(--border-default)] ${collapsed ? 'w-12' : 'w-(--sidebar-w)'}`
            // Slides on `translate` only, 300ms easeOutQuart — claude.ai's
            // drawer motion. `invisible` when shut keeps it out of the tab order.
            : `drawer-motion w-full sm:w-[288px] sm:shadow-[var(--overlay-ring),var(--shadow-overlay)] transition-[translate,visibility] duration-(--dur-drawer) ease-(--ease-drawer) ${
                mobileMenuOpen ? 'translate-x-0' : '-translate-x-full invisible'
              }`
        }`}
      >
        {/* Logo — clicks to Home. In the drawer a ✕ sits before it (claude.ai). */}
        <div className={`flex items-center shrink-0 ${showCollapsed ? 'justify-center px-1 h-12' : isDesktop ? 'px-4 h-bar' : 'gap-1 px-2.5 h-12'}`}>
          {!isDesktop && (
            <button
              type="button"
              onClick={closeMobileMenu}
              aria-label="Close sidebar"
              className={ICON_BTN}
            >
              <X />
            </button>
          )}
          <button
            type="button"
            onClick={() => { closeMobileMenu(); navigate('/dashboard') }}
            aria-label="Go to Home"
            className="flex items-center cursor-pointer"
          >
            {/* One mark at every state: lockup 20 (mark 16), and the same 16px
                mark on the rail, so collapsing never resizes it. Expanded,
                px-4 starts the mark on the row-icon column (x16). */}
            {showCollapsed ? <KolumnLogo size={16} /> : <KolumnLockup text={20} />}
          </button>
        </div>

        {/* Nav items */}
        <nav aria-label="Primary" className={`flex-1 pt-2 overflow-y-auto ${showCollapsed ? 'px-1' : 'px-2'}`}>
          <SidebarNav
            collapsed={showCollapsed}
            isDesktop={isDesktop}
            workspaceSidebarOpen={workspaceSidebarOpen}
            toggleWorkspaceSidebar={toggleWorkspaceSidebar}
            pathname={location.pathname}
            navigate={navigate}
            closeMobileMenu={closeMobileMenu}
            invitationCount={invitationCount}
            projectsActive={selection?.kind === 'nav'}
          />

          {/* The board lists are the part that reads live data; if they
              crash, only they are swapped out (owner's pick 2026-12-09). */}
          <InlineErrorBoundary name="boards" fallback={(retry) => (showCollapsed ? null : <SidebarListError onRetry={retry} />)}>
          <RenderInside>{() => (<>
          {/* ── Pinned section ── projects and boards in pin order; no plus or
              menu, and gone with the sidebar's other lists when collapsed. */}
          {!showCollapsed && shownPins.length > 0 && (
            <div className="flex flex-col pt-2">
              <SectionHeader label="Pinned" collapsed={pinnedCollapsed} onToggle={() => setPinnedCollapsed((c) => !c)} />
              <div className={`flex flex-col gap-px ${pinnedCollapsed ? 'hidden' : ''}`}>
                {shownPins.map((pin) => {
                  if (pin.kind === 'project') {
                    const project = projects[pin.id]
                    return (
                      <SidebarProjectItem
                        key={`project:${pin.id}`}
                        project={project}
                        active={selection?.kind === 'pin' && selection.id === pin.id}
                        onNavigate={closeMobileMenu}
                        onUnpin={(id) => togglePin('project', id)}
                        onArchive={project.ownerId === user?.id ? archiveProject : undefined}
                        onDelete={project.ownerId === user?.id ? setConfirmDeleteProjectId : undefined}
                      />
                    )
                  }
                  const board = allBoards[pin.id]
                  // The same row and menu it has in its own section.
                  const own = board.owner_id === user?.id
                  return (
                    <div key={`board:${pin.id}`} data-testid="pinned-row">
                      <SidebarBoardItem
                        {...itemPropsFor(board, { editable: own, deletable: own, leavable: !own && !board.workspace_id })}
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* ── Boards section ── (hidden when filtering to a specific workspace) */}
          {!showCollapsed && showPersonalBoards && (
            <div className="flex flex-col pt-2">
              <SectionHeader
                label="Boards"
                menu={boardListMenu()}
                collapsed={boardsCollapsed}
                onToggle={toggleBoardsCollapsed}
                onPlusClick={() => { triggerCreateBoard(); closeMobileMenu() }}
                plusTitle="New board"
              />
              <div className={`flex flex-col gap-px ${boardsCollapsed ? 'hidden' : ''}`}>
                {personalBoards.map((board) => (
                  <SidebarBoardItem key={board.id} {...itemPropsFor(board, { editable: true, deletable: true })} />
                ))}
                {!boardsLoading && personalBoards.length === 0 && <SidebarEmptyLine allPinned={personalAll.length > 0} />}
              </div>
            </div>
          )}

          {/* ── Workspaces: each workspace name is its own small subheading ── */}
          {!showCollapsed && workspaceList.map((ws) => {
            const wsAll = Object.values(allBoards).filter((b) => b.workspace_id === ws.id)
            const wsBoards = arrangeBoards(wsAll, { sort: boardSort, pinned: pinnedIds })
            const isCollapsed = !!collapsedSpaces[ws.id]
            return (
              <div key={ws.id}>
                <div className="flex flex-col pt-2">
                  <SectionHeader
                    label={ws.name}
                    collapsed={isCollapsed}
                    onToggle={() => toggleSpaceCollapsed(ws.id)}
                    onPlusClick={() => { triggerCreateBoard({ workspaceId: ws.id }); closeMobileMenu() }}
                    plusTitle={`New board in ${ws.name}`}
                    menu={boardListMenu(ws.name)}
                  />
                </div>
                <div className={`flex flex-col gap-px ${isCollapsed ? 'hidden' : ''}`}>
                  {wsBoards.map((board) => {
                    const canEdit = board.owner_id === user?.id
                    return (
                      <SidebarBoardItem
                        key={board.id}
                        {...itemPropsFor(board, { editable: canEdit, deletable: canEdit })}
                      />
                    )
                  })}
                  {!boardsLoading && wsBoards.length === 0 && <SidebarEmptyLine allPinned={wsAll.length > 0} />}
                </div>
              </div>
            )
          })}

          {/* ── Shared with me ── (hidden when filtering to a specific workspace) */}
          {!showCollapsed && showSharedBoards && sharedBoards.length > 0 && (
            <div className="flex flex-col pt-2">
              <SectionHeader
                label="Shared with me"
                collapsed={sharedBoardsCollapsed}
                onToggle={toggleSharedBoardsCollapsed}
              />
              <div className={`flex flex-col gap-px ${sharedBoardsCollapsed ? 'hidden' : ''}`}>
                {sharedUnpinned.map((board) => (
                  <SidebarBoardItem key={board.id} {...itemPropsFor(board, { editable: false, deletable: false, leavable: true })} />
                ))}
                {sharedUnpinned.length === 0 && <SidebarEmptyLine allPinned />}
              </div>
            </div>
          )}

          </>)}</RenderInside>
          </InlineErrorBoundary>

          {/* Collapsed: show the active board's icon (last opened) — falls
              back to Kanban when no real board is active. '__all__' is the
              pseudo "All tasks" id and has no icon, so it falls through too. */}
          {showCollapsed && (() => {
            const activeBoard = activeBoardId && activeBoardId !== '__all__' ? allBoards[activeBoardId] : null
            // flex-col wrapper stretches Tooltip's inline-flex span to the
            // rail width (the plain-block <nav> won't); w-full + h-8 on the
            // NavLink then match SidebarNav's ROW_BASE so this rail item
            // sizes identically to its siblings (Search/Threads/Builder).
            return (
              <div className="flex flex-col">
              <Tooltip content={activeBoard?.name || 'Boards'} placement="right">
                <NavLink
                  to="/boards"
                  className={({ isActive }) =>
                    `flex w-full items-center justify-center h-8 px-2 rounded-lg text-body transition-colors duration-[var(--dur-hover)] ease-hover overflow-hidden ${
                      isActive
                        ? 'bg-[var(--color-mauve-cream)] text-[var(--text-primary)]'
                        : 'text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)] active:bg-[var(--fill-ghost-hover)]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <DynamicIcon
                      name={activeBoard?.icon || 'cards-three'}
                      weight={isActive ? 'fill' : 'regular'}
                      className="w-5 h-5 shrink-0"
                    />
                  )}
                </NavLink>
              </Tooltip>
              </div>
            )
          })()}
        </nav>

        {isDesktop && !showCollapsed && <SidebarChecklist />}

        {/* Phones get the account row too — it replaced the header avatar. */}
        {(
          <SidebarBottom
            isDesktop={isDesktop}
            collapsed={collapsed}
            showCollapsed={showCollapsed}
            onToggle={toggle}
            workspaceSidebarOpen={workspaceSidebarOpen}
          />
        )}
      </aside>

      <Presence value={confirmDeleteBoardId}>
        {(targetId, shown) => (
          <ConfirmModal
            open={shown}
            title="Delete board"
            message="This will permanently delete the board and all its tasks."
            onConfirm={() => {
              deleteBoard(targetId)
              setConfirmDeleteBoardId(null)
              // After the dialog unmounts (and #root stops being inert).
              const target = deleteFocusRef.current
              deleteFocusRef.current = null
              if (target) requestAnimationFrame(() => { if (target.isConnected) target.focus() })
            }}
            onCancel={() => { deleteFocusRef.current = null; setConfirmDeleteBoardId(null) }}
          />
        )}
      </Presence>

      <Presence value={confirmDeleteProjectId}>
        {(targetId, shown) => (
          <ConfirmModal
            open={shown}
            title={`Delete ${projects[targetId]?.name ?? 'project'}?`}
            message="Its boards and threads stay; they just leave the project."
            onConfirm={() => { deleteProject(targetId); setConfirmDeleteProjectId(null) }}
            onCancel={() => setConfirmDeleteProjectId(null)}
          />
        )}
      </Presence>

      <Presence value={archivedOpen}>
        {(_, shown) => (
          <ArchivedBoardsDialog
            open={shown}
            boards={archivedBoards}
            placeOf={(b) => (b.workspace_id ? workspaces[b.workspace_id]?.name || 'Workspace' : 'Boards')}
            onClose={() => setArchivedOpen(false)}
            onRestore={restoreBoard}
            onDelete={deleteArchivedBoard}
          />
        )}
      </Presence>

      <Presence value={confirmLeaveBoardId}>
        {(targetId, shown) => (
          <ConfirmModal
            open={shown}
            title="Leave board"
            message="You'll lose access to this board. The owner can re-invite you later."
            confirmLabel="Leave"
            onConfirm={() => {
              leaveBoard(targetId)
              setConfirmLeaveBoardId(null)
              // If the user leaves the board they're currently viewing,
              // bounce them off it so they don't see a "no access" flash.
              if (activeBoardId === targetId) {
                setActiveBoard(null)
                navigate('/dashboard')
              }
            }}
            onCancel={() => setConfirmLeaveBoardId(null)}
          />
        )}
      </Presence>
    </>
  )
}
