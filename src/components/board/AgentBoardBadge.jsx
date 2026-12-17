import { Robot } from '@phosphor-icons/react'

import Badge from '../ui/Badge'
import { useBoardStore } from '../../store/boardStore'
import { useAgentStore } from '../../store/agentStore'
import { activityState, STATE_WORD, TOOL_LABEL } from '../../store/agentSessions'
import { useNow } from '../../hooks/useNow'
import { cn } from '../../utils/cn'

const DANGER = 'text-[var(--text-danger)]'

// The board header's agent badge (owner, 2026-12-15): `Tool · State · N need
// you · N failed`. Only on a board an agent session keeps, and only once that
// session is loaded; the counts appear only when there is something to show.
// "Error" and "N failed" are the danger words (spec 2026-12-16, matching the
// red ring). A toggle button, like Board details beside it: it opens the
// session panel and is pressed while it's open. The 18px pill grows an
// invisible hit area to 28px (DESIGN §4 tap targets). `className` places it:
// the board header renders it twice, inline from `sm` up and on its own line
// under the header on a phone (owner, 2026-12-17).
export default function AgentBoardBadge({ boardId, onOpen, expanded = false, className }) {
  const sessionId = useBoardStore((s) => s.boards[boardId]?.agent_session_id)
  const session = useAgentStore((s) => (sessionId ? s.sessions[sessionId] : null))
  // Ticks so "Working" turns "Quiet" while the board is open.
  const now = useNow(30000)
  if (!session) return null

  const state = activityState(session, now)
  const live = state !== 'stopped'
  const n = live ? session.needs_you_count || 0 : 0
  const failed = live ? session.failed_count || 0 : 0

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-pressed={expanded}
      className={cn("group relative shrink-0 rounded-full cursor-pointer after:absolute after:-inset-x-1 after:-inset-y-[5px] after:content-['']", className)}
    >
      <Badge
        tone={expanded ? 'current' : 'neutral'}
        className={`gap-1 transition-colors duration-[var(--dur-hover)] ease-hover ${expanded ? '' : 'group-hover:bg-[var(--fill-secondary-hover)]'}`}
      >
        <Robot size={16} aria-hidden="true" />
        <span>
          {TOOL_LABEL[session.tool] || TOOL_LABEL.other}
          {' · '}
          {state === 'error' ? <span className={DANGER}>{STATE_WORD.error}</span> : STATE_WORD[state]}
          {n > 0 && ` · ${n === 1 ? '1 needs you' : `${n} need you`}`}
          {failed > 0 && <>{' · '}<span className={DANGER}>{failed} failed</span></>}
        </span>
      </Badge>
    </button>
  )
}
