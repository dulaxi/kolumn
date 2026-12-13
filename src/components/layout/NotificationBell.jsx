import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatDistanceToNow } from 'date-fns'
import { ArrowRight, At, Bell, ChatCircle, Check, Kanban, UserPlus, Users } from '@phosphor-icons/react'
import { useNotificationStore } from '../../store/notificationStore'
import { useBoardStore } from '../../store/boardStore'
import { useBoardSharingStore } from '../../store/boardSharingStore'
import { useWorkspacesStore } from '../../store/workspacesStore'
import Button from '../ui/Button'
import Popover from '../ui/Popover'
import Tooltip from '../ui/Tooltip'

/* ─── shared bits used by both invitation + notification rows ───── */

// Rows follow the Menu vocabulary (claude.ai menus): inset 8px-radius rows
// with a hover fill, no dividers, 14px text, 16px icons, 12px meta.
const ROW_BASE =
  'flex items-start gap-3 w-full px-2.5 py-2 rounded-lg text-left ' +
  'transition-colors duration-[var(--dur-hover)] ease-hover'

const ICON_BASE = 'mt-0.5 shrink-0'
const ICON_SIZE = 'w-4 h-4'

const NOTIFICATION_ICONS = {
  mention: At,
  assignment: UserPlus,
  assigned: UserPlus,
  moved: ArrowRight,
}

function SectionLabel({ children }) {
  return (
    <p className="px-2.5 pt-2 pb-1 text-caption text-[var(--text-muted)]">
      {children}
    </p>
  )
}

function AcceptButton({ onClick }) {
  return (
    <Button size="sm" onClick={onClick}>
      <Check size={16} />
      Accept
    </Button>
  )
}

function DeclineButton({ onClick }) {
  return (
    <Button size="sm" variant="secondary" onClick={onClick}>
      Decline
    </Button>
  )
}

/* Single invitation row — same shell for board and workspace types,
   the only differences are the icon and the body copy. */
function InvitationRow({ icon, body, onAccept, onDecline }) {
  return (
    <div className={ROW_BASE}>
      <div className={ICON_BASE}>{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-body text-[var(--text-secondary)]">{body}</p>
        <div className="flex items-center gap-1.5 mt-2">
          <AcceptButton onClick={onAccept} />
          <DeclineButton onClick={onDecline} />
        </div>
      </div>
    </div>
  )
}

/* ─── component ─────────────────────────────────────────────────── */

// `placement` controls the dropdown panel's anchor.
// `tooltipPlacement` (optional) overrides the hover-tooltip anchor —
// pass "right" when the bell is in a collapsed sidebar so the tooltip
// flies out sideways instead of clipping against the narrow column.
export default function NotificationBell({ placement = 'top', tooltipPlacement }) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const notifications = useNotificationStore((s) => s.notifications)
  const unreadCount = useNotificationStore((s) => s.unreadCount)
  const markAsRead = useNotificationStore((s) => s.markAsRead)
  const markAllAsRead = useNotificationStore((s) => s.markAllAsRead)
  const setActiveBoard = useBoardStore((s) => s.setActiveBoard)

  // Board invitations: actionable in the bell (Accept / Decline inline).
  // Workspace invitations: visible in the bell as a passive notice that
  // routes the user to the Workspace page (which is where the actual
  // accept/decline UI lives — single source of truth for workspace flow).
  const boardInvitations = useBoardSharingStore((s) => s.invitations)
  const acceptBoardInvitation = useBoardSharingStore((s) => s.acceptInvitation)
  const declineBoardInvitation = useBoardSharingStore((s) => s.declineInvitation)
  const workspaceInvitations = useWorkspacesStore((s) => s.invitations)

  const invitationCount = boardInvitations.length + workspaceInvitations.length
  // Badge counts unread notifications + pending invitations; both are
  // "things requiring your attention."
  const badgeCount = unreadCount + invitationCount
  const isEmpty = notifications.length === 0 && invitationCount === 0
  // Section labels render only when both kinds of items are present —
  // a single section reads cleanly without a header above it.
  const showSectionLabels = invitationCount > 0 && notifications.length > 0

  const popoverPlacement = placement === 'top' ? 'top-start' : 'bottom-end'
  const finalTooltipPlacement = tooltipPlacement || (placement === 'top' ? 'top' : 'bottom')

  const panel = (
    <div className="w-[360px]">
      {/* Header — one 36px line, no divider (claude.ai menus). */}
      <div className="flex items-center justify-between h-9 pl-2.5">
        <span className="text-body font-medium text-[var(--text-primary)]">Notifications</span>
        {unreadCount > 0 && (
          <Button variant="ghost" size="sm" onClick={markAllAsRead}>
            Mark all read
          </Button>
        )}
      </div>

      <div className="max-h-96 overflow-y-auto subtle-scrollbar">
        {/* Invitations — actionable, sit at the top */}
        {invitationCount > 0 && (
          <>
            {showSectionLabels && <SectionLabel>Invitations</SectionLabel>}
            {boardInvitations.map((inv) => {
              const boardName = inv.boards?.name || 'Untitled board'
              const inviter = inv.inviter?.display_name || inv.inviter?.email || 'Someone'
              return (
                <InvitationRow
                  key={`board-inv-${inv.id}`}
                  icon={<Kanban className={`${ICON_SIZE} text-[var(--text-secondary)]`} />}
                  body={
                    <>
                      <span className="font-medium text-[var(--text-primary)]">{inviter}</span> invited you to{' '}
                      <span className="font-medium text-[var(--text-primary)]">{boardName}</span>
                    </>
                  }
                  onAccept={() => acceptBoardInvitation(inv.id)}
                  onDecline={() => declineBoardInvitation(inv.id)}
                />
              )
            })}
            {/* Workspace invitations — passive notice. Clicking the row
                navigates to /workspace where the actual Accept/Decline
                UI lives (single source of truth for workspace flow). */}
            {workspaceInvitations.map((inv) => {
              const wsName = inv.workspaces?.name || inv.workspace?.name || 'Workspace'
              const inviter = inv.inviter?.display_name || inv.inviter?.email || 'Someone'
              return (
                <button
                  key={`ws-inv-${inv.id}`}
                  type="button"
                  onClick={() => { setOpen(false); navigate('/workspace') }}
                  className={`${ROW_BASE} hover:bg-[var(--fill-ghost-hover)] cursor-pointer`}
                >
                  <div className={ICON_BASE}>
                    <Users className={`${ICON_SIZE} text-[var(--text-secondary)]`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-body text-[var(--text-secondary)]">
                      <span className="font-medium text-[var(--text-primary)]">{inviter}</span> invited you to the{' '}
                      <span className="font-medium text-[var(--text-primary)]">{wsName}</span> workspace
                    </p>
                    <p className="inline-flex items-center gap-1 mt-0.5 text-caption text-[var(--text-muted)]">
                      Manage in Workspace
                      <ArrowRight className="w-4 h-4" />
                    </p>
                  </div>
                </button>
              )
            })}
          </>
        )}

        {/* Notifications — passive, sit below invitations */}
        {notifications.length > 0 && (
          <>
            {showSectionLabels && <SectionLabel>Activity</SectionLabel>}
            {notifications.map((n) => {
              // Icons are secondary like every row icon (DESIGN.md §5): lime
              // means success and mauve means selected, neither fits here.
              // cardsSlice writes 'assignment'; 'assigned' is the older name.
              const Icon = NOTIFICATION_ICONS[n.type] || ChatCircle
              const icon = <Icon className={`${ICON_SIZE} text-[var(--text-secondary)]`} />

              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    if (!n.read) markAsRead(n.id)
                    if (n.card_id && n.board_id) {
                      setActiveBoard(n.board_id)
                      setOpen(false)
                      navigate('/boards')
                      setTimeout(() => {
                        window.dispatchEvent(new CustomEvent('kolumn:open-card', { detail: { cardId: n.card_id } }))
                      }, 100)
                    }
                  }}
                  className={`${ROW_BASE} hover:bg-[var(--fill-ghost-hover)] cursor-pointer`}
                >
                  <div className={ICON_BASE}>{icon}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-body text-[var(--text-secondary)]">
                      <span className="font-medium text-[var(--text-primary)]">{n.actor_name || 'Someone'}</span>{' '}
                      {n.title}
                    </p>
                    {n.body && (
                      <p className="text-caption text-[var(--text-muted)] truncate mt-0.5">{n.body}</p>
                    )}
                    <p className="text-caption text-[var(--text-muted)] mt-0.5">
                      {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                    </p>
                  </div>
                  {!n.read && (
                    <span aria-label="Unread" className="mt-1.5 size-2 rounded-full bg-[var(--color-copper)] shrink-0" />
                  )}
                </button>
              )
            })}
          </>
        )}

        {/* Empty state — only when both sections are empty */}
        {isEmpty && (
          <p className="px-2.5 py-8 text-body text-[var(--text-muted)] text-center">No notifications yet</p>
        )}
      </div>
    </div>
  )

  return (
    <Popover open={open} onOpenChange={setOpen} placement={popoverPlacement} panel={panel} className="inline-flex">
      <Tooltip content="Notifications" placement={finalTooltipPlacement} disabled={open}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={`Notifications${badgeCount > 0 ? ` (${badgeCount} pending)` : ''}`}
          className="relative size-7 rounded-lg text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)] transition-colors duration-[var(--dur-hover)] ease-hover shrink-0 inline-flex items-center justify-center"
        >
          <Bell weight={open ? 'fill' : 'regular'} />
          {badgeCount > 0 && (
            // A dot, not a count (owner's pick B, 2026-12-09): the number
            // lives in the list; the dot only says "something new".
            <span aria-hidden="true" className="absolute top-1 right-1 size-2 rounded-full bg-[var(--color-copper)] shadow-[0_0_0_2px_var(--surface-sidebar)]" />
          )}
        </button>
      </Tooltip>
    </Popover>
  )
}
