import { formatDistanceToNow } from 'date-fns'
import { CheckSquare, Clock } from '@phosphor-icons/react'
import DynamicIcon from '../board/DynamicIcon'
import { CARD_CHIP } from '../../constants/buttonStyles'

// A board on the project page: 36px icon tile + name, then done/total and
// last-edited chips. No second line. Presentational: the page passes the
// numbers. `lastEdited` is an ISO string or null.
export default function ProjectBoardCard({ board, done = 0, total = 0, lastEdited = null, onOpen }) {
  return (
    <div
      role="link"
      tabIndex={0}
      onClick={() => onOpen?.()}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          onOpen?.()
        }
      }}
      className="p-3.5 flex flex-col gap-3 rounded-2xl border border-[var(--color-mist)] bg-[var(--surface-page)] hover:bg-[var(--surface-card)] hover:border-[var(--ink-soft)] transition-colors cursor-pointer"
    >
      <div className="flex items-center gap-2.5">
        <div className="flex w-9 h-9 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-raised)]">
          <DynamicIcon name={board.icon || 'cards-three'} className="w-5 h-5 text-[var(--text-primary)]" />
        </div>
        <span className="text-body font-[450] truncate text-[var(--text-primary)]">{board.name}</span>
      </div>
      <div className="flex items-center gap-1">
        <span className={`${CARD_CHIP} tabular-nums`}><CheckSquare size={16} className="shrink-0" />{done}/{total}</span>
        {lastEdited && (
          <span className={CARD_CHIP}>
            <Clock size={16} className="shrink-0" />
            {formatDistanceToNow(new Date(lastEdited), { addSuffix: true })}
          </span>
        )}
      </div>
    </div>
  )
}
