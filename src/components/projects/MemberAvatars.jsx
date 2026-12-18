import PersonAvatar from '../PersonAvatar'
import Tooltip from '../ui/Tooltip'

const SHOWN = 3

// Who's on a project: up to three 16px avatars side by side (never an
// overlapping, ringed stack — DESIGN.md §2), then "+N". The names are in
// the tooltip.
export default function MemberAvatars({ names = [] }) {
  if (names.length === 0) return null
  const extra = names.length - SHOWN
  return (
    <Tooltip content={names.join(', ')}>
      <span data-member-avatars className="inline-flex items-center gap-1" aria-label={`Members: ${names.join(', ')}`} role="img">
        {names.slice(0, SHOWN).map((n) => <PersonAvatar key={n} name={n} size="xs" />)}
        {extra > 0 && <span className="text-caption text-[var(--text-secondary)] tabular-nums">+{extra}</span>}
      </span>
    </Tooltip>
  )
}
