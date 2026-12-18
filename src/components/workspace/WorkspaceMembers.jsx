import { useRef, useState } from 'react'
import { X } from '@phosphor-icons/react'
import ConfirmModal from '../board/ConfirmModal'
import Skeleton from '../ui/Skeleton'
import ProfilePicture from '../ui/ProfilePicture'
import { useProfilePictureStore } from '../../store/profilePictureStore'
import { isPicture } from '../../lib/profilePicture'
import { getAvatarColor, getAvatarTextColor, getInitials } from '../../utils/formatting'
import { ROW_ICON_BTN } from '../../constants/buttonStyles'
import SettingsSection from '../settings/SettingsSection'
import { nextFocusTarget } from '../../utils/focusAfterRemove'
import Tooltip from '../ui/Tooltip'
import Presence from '../ui/presence'

// Settings-row vocabulary (DESIGN.md §4, round 2): no box, rows 12px above
// and below with a --border-subtle hairline between them, 14px name over a
// 14px muted email.
const ROW = 'flex items-center gap-3 py-3 border-t border-[var(--border-subtle)] first:border-t-0'

export default function WorkspaceMembers({ members, membersLoaded, currentUserId, isOwner, onRemove }) {
  // Removing someone's access is destructive: it asks first, like deleting a
  // project (ConfirmModal), instead of happening on the click.
  const [pending, setPending] = useState(null)
  // Where focus goes after a confirmed removal (A22): picked on the click,
  // used once the dialog has closed, as the sidebar's board delete does.
  const focusRef = useRef(null)
  const storedPicture = useProfilePictureStore((s) => s.picture)
  const myPicture = isPicture(storedPicture) ? storedPicture : null
  return (
    <>
    <Presence value={pending}>
      {(member, shown) => (
        <ConfirmModal
          open={shown}
          title={`Remove ${member.display_name}?`}
          message="They lose access to every board in this workspace. You can invite them again."
          confirmLabel="Remove"
          onCancel={() => { focusRef.current = null; setPending(null) }}
          onConfirm={() => {
            onRemove(member.user_id)
            setPending(null)
            const target = focusRef.current
            focusRef.current = null
            if (target) requestAnimationFrame(() => { if (target.isConnected) target.focus() })
          }}
        />
      )}
    </Presence>
    <SettingsSection
      as="h2"
      title="Members"
      description="Everyone in this workspace can see all its boards and be assigned to cards."
    >
      <div>
        {!membersLoaded ? (
          <ul>
            {[0, 1].map((i) => (
              <li key={`sk-${i}`} className={ROW}>
                <Skeleton variant="circle" width={32} height={32} className="shrink-0" />
                <div className="flex-1 min-w-0">
                  <Skeleton variant="line" width={112} height={12} />
                  <Skeleton variant="line" width={144} height={10} className="mt-1.5 opacity-60" />
                </div>
              </li>
            ))}
          </ul>
        ) : members.length === 0 ? (
          <div className="py-3 text-body text-[var(--text-muted)]">No members yet.</div>
        ) : (
          <ul>
            {members.map((m) => {
              const isSelf = m.user_id === currentUserId
              const bg = m.color || getAvatarColor(m.display_name || 'User')
              const textColor = getAvatarTextColor(bg)
              return (
                <li key={m.user_id} data-row="" className={ROW}>
                  {/* You see your picture; everyone else is initials. */}
                  {myPicture && isSelf ? (
                    <ProfilePicture picture={myPicture} size={32} />
                  ) : (
                    <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${bg} ${textColor}`}>
                      <span className="text-caption font-medium">{getInitials(m.display_name || 'U')}</span>
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-body text-[var(--text-primary)] truncate">
                        {m.display_name}{isSelf ? ' (you)' : ''}
                      </span>
                      {m.role === 'owner' && (
                        <span className="text-caption text-[var(--text-muted)]">Owner</span>
                      )}
                    </div>
                    {m.email && (
                      <div className="text-body text-[var(--text-muted)] truncate">{m.email}</div>
                    )}
                  </div>
                  {isOwner && m.role !== 'owner' && (
                    <Tooltip content="Remove">
                    <button
                      type="button"
                      data-row-remove=""
                      onClick={(e) => {
                        focusRef.current = nextFocusTarget(e.currentTarget, { fallback: () => document.getElementById('main') })
                        setPending(m)
                      }}
                      aria-label={`Remove ${m.display_name}`}
                      className={ROW_ICON_BTN}
                    >
                      <X />
                    </button>
                    </Tooltip>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </SettingsSection>
    </>
  )
}
