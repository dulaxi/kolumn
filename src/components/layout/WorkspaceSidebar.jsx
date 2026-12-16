import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Check, Cube, Plus, X } from '@phosphor-icons/react'
import { resolveWorkspaceColor } from '../../constants/colors'
import { useSettingsStore } from '../../store/settingsStore'
import { useWorkspacesStore } from '../../store/workspacesStore'
import { useBoardSharingStore } from '../../store/boardSharingStore'
import { useBoardStore } from '../../store/boardStore'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import WorkspaceCreateModal from '../workspace/WorkspaceCreateModal'
import ConfirmModal from '../board/ConfirmModal'
import SidebarBoardItem from './SidebarBoardItem'
import DynamicIcon from '../board/DynamicIcon'
import Tooltip from '../ui/Tooltip'
import { ROW_ICON_BTN, SIDEBAR_ICON_BTN, SIDEBAR_ROW, SIDEBAR_ROW_ACTIVE, SIDEBAR_ROW_REST } from '../../constants/buttonStyles'
import Presence from '../ui/presence'

/**
 * WorkspaceSidebar — Claude skills/connectors style list of workspaces.
 * Each item: icon + name, click to set active, hover & active states.
 * "Personal" is always first and is the default (activeWorkspaceId === null).
 */
export default function WorkspaceSidebar() {
  const open = useSettingsStore((s) => s.workspaceSidebarOpen)
  const close = useSettingsStore((s) => s.closeWorkspaceSidebar)
  const isDesktop = useIsDesktop()

  const workspaces = useWorkspacesStore((s) => s.workspaces)
  const activeWorkspaceId = useWorkspacesStore((s) => s.activeWorkspaceId)
  const fetchWorkspaces = useWorkspacesStore((s) => s.fetchWorkspaces)
  const setActiveWorkspace = useWorkspacesStore((s) => s.setActiveWorkspace)

  // Shared boards section: pending invitations (with accept/decline) +
  // accepted shared boards (click-through to /boards).
  const boardInvitations = useBoardSharingStore((s) => s.invitations)
  const sharedBoards = useBoardSharingStore((s) => s.sharedBoards)
  const acceptBoardInvitation = useBoardSharingStore((s) => s.acceptInvitation)
  const declineBoardInvitation = useBoardSharingStore((s) => s.declineInvitation)
  const leaveBoard = useBoardSharingStore((s) => s.leaveBoard)
  const setActiveBoard = useBoardStore((s) => s.setActiveBoard)
  const activeBoardId = useBoardStore((s) => s.activeBoardId)
  const hasShared = boardInvitations.length > 0 || sharedBoards.length > 0

  const location = useLocation()
  const navigate = useNavigate()

  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [confirmLeaveId, setConfirmLeaveId] = useState(null)

  useEffect(() => {
    if (open) fetchWorkspaces()
  }, [open, fetchWorkspaces])

  // Auto-close on real navigation (not initial mount or first render with stale path)
  const prevPathRef = useRef(location.pathname)
  useEffect(() => {
    const prev = prevPathRef.current
    prevPathRef.current = location.pathname
    if (prev !== location.pathname && open && location.pathname !== '/workspace') {
      close()
    }
  }, [location.pathname, open, close])

  if (!open || !isDesktop) return null

  const workspaceList = Object.values(workspaces)

  return (
    <>
    <aside className="fixed top-0 left-12 h-dvh w-[280px] bg-[var(--surface-sidebar)] border-r border-[var(--border-default)] flex flex-col z-30 animate-slide-in-right">
      {/* Header */}
      {/* The sidebar's 45px bar, like the main sidebar's logo row. */}
      <div className="flex items-center gap-2 h-bar shrink-0 px-3">
        <button
          type="button"
          onClick={() => { close(); navigate('/dashboard') }}
          aria-label="Back to dashboard"
          className={ROW_ICON_BTN}
        >
          <ArrowLeft />
        </button>
        <span className="text-reading font-semibold text-[var(--text-primary)] flex-1">Workspaces</span>
        <button
          type="button"
          onClick={() => setCreateModalOpen(true)}
          aria-label="Create workspace"
          className={ROW_ICON_BTN}
        >
          <Plus />
        </button>
      </div>

      {/* Scrollable list — Claude skills/connectors pattern */}
      <div className="flex flex-col gap-px flex-1 overflow-y-auto p-2">
        {/* Workspace list */}
        {workspaceList.map((ws) => {
          const isActive = activeWorkspaceId === ws.id
          return (
            <button
              key={ws.id}
              type="button"
              onClick={() => {
                setActiveWorkspace(ws.id)
                if (location.pathname !== '/workspace') navigate('/workspace')
              }}
              // The main sidebar's row: 32px, 8 / 4 padding, 8px gap.
              className={`${SIDEBAR_ROW} gap-2 pl-2 pr-1 ${isActive ? SIDEBAR_ROW_ACTIVE : SIDEBAR_ROW_REST}`}
            >
              <span className="flex size-5 items-center justify-center">
                <Cube weight="fill" className="w-4 h-4" style={{ color: resolveWorkspaceColor(ws) }} />
              </span>
              <span className="text-left flex-1 min-w-0 fade-out-right">{ws.name}</span>
            </button>
          )
        })}

        {/* Empty state hint for first-time users (when no workspaces yet) */}
        {workspaceList.length === 0 && (
          <div className="px-4 py-4 text-center">
            <p className="text-caption text-[var(--text-secondary)]">No workspaces yet.</p>
            <p className="text-caption text-[var(--text-secondary)] mt-1">Create one from the header.</p>
          </div>
        )}

        {/* ── Shared with me ── matches the main sidebar's section
            pattern exactly: text-caption muted header + SidebarBoardItem
            rows for accepted shares. Pending invitations get the same
            row dimensions (h-8 py-1.5 px-4 rounded-lg text-body) but with
            italic name + tick/cross actions on the right. */}
        {hasShared && (
          <div className="pt-4">
            {/* The main sidebar's section heading: 28px, 10px indent,
                12px w520 in the section-label grey. */}
            <div className="flex h-7 items-center justify-between gap-2 pl-2.5 pr-1 mb-px">
              <span className="text-caption font-[520] text-[var(--text-section-label)] truncate">Shared with me</span>
            </div>
            <div className="flex flex-col gap-px">
              {/* Pending invitations — same row chrome as SidebarBoardItem
                  (h-8, px-4, board-icon glyph, plain name). Right-side
                  actions: black check (accept), faded X (decline). */}
              {boardInvitations.map((inv) => {
                const boardName = inv.boards?.name || 'Untitled board'
                const boardIcon = inv.boards?.icon
                return (
                  <Tooltip key={`inv-${inv.id}`} content={`Invitation to "${boardName}"`}>
                    <div
                      className="flex items-center justify-between w-full h-8 py-1.5 px-4 rounded-lg text-body text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)] transition-colors duration-[var(--dur-hover)] ease-hover group"
                    >
                      <span className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="flex items-center justify-center shrink-0 size-4">
                          <DynamicIcon
                            name={boardIcon || 'cards-three'}
                            className="w-4 h-4 text-[var(--text-secondary)]"
                          />
                        </span>
                        <span className="flex-1 min-w-0 fade-out-right">{boardName}</span>
                      </span>
                      <span className="flex items-center gap-0.5 shrink-0">
                        <Tooltip content="Accept" placement="top">
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); acceptBoardInvitation(inv.id) }}
                            aria-label={`Accept invitation to ${boardName}`}
                            className={SIDEBAR_ICON_BTN}
                          >
                            <Check size={16} />
                          </button>
                        </Tooltip>
                        <Tooltip content="Decline" placement="top">
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); declineBoardInvitation(inv.id) }}
                            aria-label={`Decline invitation to ${boardName}`}
                            className={SIDEBAR_ICON_BTN}
                          >
                            <X size={16} />
                          </button>
                        </Tooltip>
                      </span>
                    </div>
                  </Tooltip>
                )
              })}
              {/* Accepted shared boards — same SidebarBoardItem the main
                  sidebar uses, so the row chrome is identical. */}
              {sharedBoards.filter((board) => !board.archived_at).map((board) => (
                <SidebarBoardItem
                  key={board.id}
                  board={board}
                  active={false}
                  editable={false}
                  deletable={false}
                  leavable
                  onSelect={(id) => { setActiveBoard(id); navigate('/boards') }}
                  onLeave={(id) => setConfirmLeaveId(id)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>

    <WorkspaceCreateModal open={createModalOpen} onClose={() => setCreateModalOpen(false)} />

    <Presence value={confirmLeaveId}>
      {(boardId, shown) => (
        <ConfirmModal
          open={shown}
          title="Leave board"
          message="You'll lose access to this board. The owner can re-invite you later."
          confirmLabel="Leave"
          onConfirm={() => {
            leaveBoard(boardId)
            if (activeBoardId === boardId) {
              setActiveBoard(null)
              navigate('/dashboard')
            }
            setConfirmLeaveId(null)
          }}
          onCancel={() => setConfirmLeaveId(null)}
        />
      )}
    </Presence>
    </>
  )
}
