import { useState } from 'react'
import { CaretRight, Check, Cube, X } from '@phosphor-icons/react'
import { useWorkspacesStore } from '../store/workspacesStore'
import { useBoardStore } from '../store/boardStore'
import WorkspaceCreateModal from '../components/workspace/WorkspaceCreateModal'
import WorkspaceDetailView from '../components/workspace/WorkspaceDetailView'
import Button from '../components/ui/Button'
import Tooltip from '../components/ui/Tooltip'
import EmptyState from '../components/ui/EmptyState'
import { TOOLBAR_BTN, TOOLBAR_BTN_FILL_PRIMARY, ROW_ICON_BTN } from '../constants/buttonStyles'
import { resolveWorkspaceColor } from '../constants/colors'

/**
 * WorkspacePage — routes between two views:
 *  - Landing (activeWorkspaceId === null): centered illustration + action cards
 *  - Detail (activeWorkspaceId set): members, invite form, danger zone
 */
export default function WorkspacePage() {
  const workspaces = useWorkspacesStore((s) => s.workspaces)
  const activeWorkspaceId = useWorkspacesStore((s) => s.activeWorkspaceId)
  const invitations = useWorkspacesStore((s) => s.invitations)
  const acceptInvitation = useWorkspacesStore((s) => s.acceptInvitation)
  const declineInvitation = useWorkspacesStore((s) => s.declineInvitation)
  const setActiveWorkspace = useWorkspacesStore((s) => s.setActiveWorkspace)
  const boards = useBoardStore((s) => s.boards)
  const [createOpen, setCreateOpen] = useState(false)
  const workspaceList = Object.values(workspaces).sort((a, b) => a.name.localeCompare(b.name))
  const boardCount = (wsId) => Object.values(boards).filter((b) => b.workspace_id === wsId).length

  // Detail view when a workspace is active (and still exists)
  if (activeWorkspaceId && workspaces[activeWorkspaceId]) {
    return <WorkspaceDetailView workspaceId={activeWorkspaceId} />
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="flex h-full w-full items-center justify-center">
        <div className="flex flex-col items-center gap-10 w-full" style={{ maxWidth: 530 }}>
          {/* Illustration + heading */}
          <EmptyState
            klay="duo"
            klayLabel="Klay joined by a teammate"
            title="Your workspaces"
            body="Workspaces group your team's boards, members, and invitations."
            action={
              <div className="flex w-[448px] max-w-full flex-col items-center gap-4">
                {/* The workspaces you have, each opening its detail view.
                    Was a bare count ("You have 1 workspace") with no way in
                    but the sidebar dropdown (owner's pick, 2026-12-09). */}
                {workspaceList.length > 0 && (
                  <ul className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] p-1 text-left">
                    {workspaceList.map((ws) => {
                      const n = boardCount(ws.id)
                      return (
                        <li key={ws.id}>
                          <button
                            type="button"
                            onClick={() => setActiveWorkspace(ws.id)}
                            className="flex w-full items-center gap-3 h-12 px-2.5 rounded-lg text-left hover:bg-[var(--fill-ghost-hover)] transition-colors"
                          >
                            <Cube weight="fill" className="shrink-0" style={{ color: resolveWorkspaceColor(ws) }} />
                            <span className="flex min-w-0 flex-1 flex-col">
                              <span className="truncate text-sm font-[450] text-[var(--text-primary)]">{ws.name}</span>
                              <span className="text-xs text-[var(--text-muted)]">{n} board{n !== 1 ? 's' : ''}</span>
                            </span>
                            <CaretRight size={16} className="shrink-0 text-[var(--text-secondary)]" />
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className={`${TOOLBAR_BTN} ${TOOLBAR_BTN_FILL_PRIMARY}`}
                >
                  New workspace
                </button>
              </div>
            }
          />

          {/* Pending invitations */}
          {invitations.length > 0 && (
            <div className="flex w-full flex-col gap-2">
              <h2 className="text-[15px] font-[550] text-[var(--text-primary)]">Pending invitations</h2>
              {invitations.map((inv) => {
                const ws = inv.workspaces
                const inviter = inv.inviter
                return (
                  <div
                    key={inv.id}
                    // A 12px tile, 1px border, no resting shadow.
                    className="flex items-center gap-3 w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4"
                  >
                    {/* Workspace vocabulary: a real workspace is the filled
                        Cube in its colour. (`icon` holds a colour name now —
                        DynamicIcon rendered nothing for it.) */}
                    <div className="h-10 w-10 shrink-0 rounded-xl bg-[var(--surface-raised)] flex items-center justify-center">
                      <Cube weight="fill" style={{ color: resolveWorkspaceColor(ws) }} />
                    </div>
                    <div className="flex flex-1 min-w-0 flex-col">
                      <span className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {ws?.name || 'Workspace'}
                      </span>
                      <span className="text-sm text-[var(--text-muted)] truncate">
                        Invited by {inviter?.display_name || inviter?.email || 'a teammate'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Tooltip content="Decline" placement="top">
                        <button
                          type="button"
                          onClick={() => declineInvitation(inv.id)}
                          aria-label="Decline"
                          className={ROW_ICON_BTN}
                        >
                          <X />
                        </button>
                      </Tooltip>
                      <Button size="sm" onClick={() => acceptInvitation(inv.id)}>
                        <Check size={16} />
                        Accept
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <WorkspaceCreateModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  )
}
