import { useState } from 'react'
import { Users } from '@phosphor-icons/react'
import { usePresenceStore } from '../../store/presenceStore'
import { othersOf } from '../../store/presence'
import { useAuthStore } from '../../store/authStore'
import { resolveProfileColor } from '../../constants/colors'
import { avatarColorClasses, getInitials } from '../../utils/formatting'
import Menu from '../ui/Menu'
import { TOOLBAR_BTN, TOOLBAR_BTN_FILL } from '../../constants/buttonStyles'

// 20px initials circle in the person's teammate colour (set once, at random,
// when their picture is first made), or the hash colour every other avatar
// uses when they have none.
function PresenceAvatar({ member }) {
  const picked = member.color ? resolveProfileColor(member.color) : null
  return (
    <span
      aria-hidden="true"
      className={`size-5 rounded-full flex items-center justify-center text-[9px] font-medium shrink-0 ${
        picked ? picked.fallbackClass : avatarColorClasses(member.name)
      }`}
      style={picked?.style}
    >
      {getInitials(member.name)}
    </span>
  )
}

// Live "who's on this board" — the current user is excluded (you know you're
// here). Owner's pick 2026-12-09 (A3): a quiet "N here" header button, the
// names in an ordinary menu — no overlapping avatar stack.
export default function PresenceBar() {
  const [open, setOpen] = useState(false)
  const members = usePresenceStore((s) => s.members)
  const selfId = useAuthStore((s) => s.profile?.id)
  const others = othersOf(members, selfId)
  if (others.length === 0) return null

  const label = `${others.length} here`
  return (
    <Menu
      open={open}
      onOpenChange={setOpen}
      placement="bottom-end"
      // A list of who is here, not a menu of actions.
      panelRole="dialog"
      panel={
        <div className="w-60">
          <Menu.Label>On this board now</Menu.Label>
          <ul>
            {others.map((mem) => (
              <li key={mem.user_id} className="flex items-center gap-2 h-7 px-2.5 text-body font-[450] text-[var(--text-primary)]">
                <PresenceAvatar member={mem} />
                <span className="truncate">{mem.name}</span>
              </li>
            ))}
          </ul>
        </div>
      }
    >
      <button
        type="button"
        aria-label={`${label}: show who`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`${TOOLBAR_BTN} ${TOOLBAR_BTN_FILL} shrink-0 whitespace-nowrap`}
      >
        <Users size={16} className="text-[var(--text-secondary)]" />
        {label}
      </button>
    </Menu>
  )
}
