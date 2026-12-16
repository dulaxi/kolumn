import { useState } from 'react'
import { Check, Cube, Plus, X } from '@phosphor-icons/react'
import { useWorkspacesStore } from '../store/workspacesStore'
import { useBoardStore } from '../store/boardStore'
import WorkspaceCreateModal from '../components/workspace/WorkspaceCreateModal'
import WorkspaceDetailView from '../components/workspace/WorkspaceDetailView'
import Button from '../components/ui/Button'
import Tooltip from '../components/ui/Tooltip'
import EmptyState from '../components/ui/EmptyState'
import { ROW_ICON_BTN } from '../constants/buttonStyles'
import { resolveWorkspaceColor } from '../constants/colors'
import { cn } from '../utils/cn'

/**
 * WorkspacePage — routes between two views:
 *  - Landing (activeWorkspaceId === null): Klay, title and create button,
 *    then a grid of workspace cards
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

  // Invitations show on both layouts.
  const invitationList = invitations.length > 0 && (
    <div className="flex w-full flex-col gap-2">
      <h2 className="text-prose leading-5 font-semibold text-[var(--text-primary)]">Pending invitations</h2>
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
              <span className="text-body font-medium text-[var(--text-primary)] truncate">
                {ws?.name || 'Workspace'}
              </span>
              <span className="text-body text-[var(--text-muted)] truncate">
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
  )

  // The Button primitive with a 20px plus, as Projects' "New project".
  const newButton = (
    <Button size="sm" onClick={() => setCreateOpen(true)}>
      <Plus size={20} />
      New workspace
    </Button>
  )

  // Owner's pick "M2" (2026-12-09), between ours and claude.ai's Projects:
  // our centred Klay, title, line and create button lead; below them the
  // workspaces sit in Claude's card grid — two columns of 64px cards, a
  // --fill-secondary tile, 12px radius, a 32px icon well, 14px / 450 name
  // and a 13px count. Each card opens the workspace's detail view.
  return (
    <div className="flex-1 overflow-y-auto">
      {/* The layout shows no title row here, so the page's h1 is for
          screen readers only (audit A18); "Your workspaces" and "Pending
          invitations" sit under it. */}
      <h1 className="sr-only">Workspaces</h1>
      <div className="flex min-h-full w-full items-center justify-center py-12">
        <div className="flex flex-col items-center gap-10 w-full px-4" style={{ maxWidth: 704 }}>
          <EmptyState
            klay="duo"
            klayLabel="Klay joined by a teammate"
            title="Your workspaces"
            body="Workspaces group your team's boards, members, and invitations."
            action={newButton}
            // With cards below, drop EmptyState's 64px above and below: the
            // grid sits the column's 40px gap under the button, and the
            // hero + grid centre as one block (64px on one side only put
            // it 32px off centre). EmptyState merges with cn(), so py-0
            // replaces its py-16.
            className={workspaceList.length > 0 ? 'py-0' : ''}
          />

          {workspaceList.length > 0 && (
            <ul
              className={cn(
                'grid w-full grid-cols-1 gap-3',
                // One workspace is one card, centred under the hero at a
                // grid column's width; two or more fill two columns.
                workspaceList.length === 1 ? 'sm:w-[calc(50%-6px)]' : 'sm:grid-cols-2',
              )}
            >
              {workspaceList.map((ws) => {
                const n = boardCount(ws.id)
                return (
                  <li key={ws.id}>
                    <button
                      type="button"
                      onClick={() => setActiveWorkspace(ws.id)}
                      className="flex w-full items-center gap-3 h-16 px-4 rounded-xl bg-[var(--fill-secondary)] text-left hover:bg-[var(--fill-secondary-hover)] transition-colors duration-[var(--dur-hover)] ease-hover"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-raised)]">
                        <Cube weight="fill" style={{ color: resolveWorkspaceColor(ws) }} />
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-body font-[450] text-[var(--text-primary)]">{ws.name}</span>
                        <span className="text-footnote text-[var(--text-secondary)]">{n} board{n !== 1 ? 's' : ''}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}

          {invitationList}
        </div>
      </div>

      <WorkspaceCreateModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  )
}
