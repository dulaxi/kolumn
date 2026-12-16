import { Robot } from '@phosphor-icons/react'

import Badge from '../ui/Badge'
import { useBoardStore } from '../../store/boardStore'
import { useAgentStore } from '../../store/agentStore'
import { sessionState, TOOL_LABEL } from '../../store/agentSessions'
import { useNow } from '../../hooks/useNow'

const STATE_WORD = { working: 'Working', quiet: 'Quiet', done: 'Done', stopped: 'Stopped' }

// The board header's agent badge (owner, 2026-12-15): `Tool · State · N need
// you`. Only on a board an agent session keeps, and only once that session is
// loaded; "N need you" appears only when there is someone to answer.
export default function AgentBoardBadge({ boardId }) {
  const sessionId = useBoardStore((s) => s.boards[boardId]?.agent_session_id)
  const session = useAgentStore((s) => (sessionId ? s.sessions[sessionId] : null))
  // Ticks so "Working" turns "Quiet" while the board is open.
  const now = useNow(30000)
  if (!session) return null

  // The State word is the session's activity, ignoring the needs-you override;
  // the count says who needs answering. A live session with only waiting_for
  // set has no count to show, so it reads "Needs you".
  const n = session.needs_you_count
  const activity = sessionState({ ...session, waiting_for: null, needs_you_count: 0 }, now)
  const word = n > 0 || activity === 'done' || activity === 'stopped' || !session.waiting_for ? STATE_WORD[activity] : 'Needs you'
  const parts = [TOOL_LABEL[session.tool] || TOOL_LABEL.other, word]
  if (n > 0 && activity !== 'stopped') parts.push(n === 1 ? '1 needs you' : `${n} need you`)

  return (
    <Badge tone="neutral" className="gap-1 shrink-0">
      <Robot size={16} aria-hidden="true" />
      {parts.join(' · ')}
    </Badge>
  )
}
