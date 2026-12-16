import { Robot } from '@phosphor-icons/react'

import Badge from '../ui/Badge'
import { useBoardStore } from '../../store/boardStore'
import { useAgentStore } from '../../store/agentStore'
import { sessionState, TOOL_LABEL } from '../../store/agentSessions'

const STATE_WORD = { waiting: 'Needs you', working: 'Working', quiet: 'Quiet', done: 'Done', stopped: 'Stopped' }

// The board header's agent badge (owner, 2026-12-15): `Tool · State · N need
// you`. Only on a board an agent session keeps, and only once that session is
// loaded; "N need you" appears only when there is someone to answer.
export default function AgentBoardBadge({ boardId }) {
  const sessionId = useBoardStore((s) => s.boards[boardId]?.agent_session_id)
  const session = useAgentStore((s) => (sessionId ? s.sessions[sessionId] : null))
  if (!session) return null

  const parts = [TOOL_LABEL[session.tool] || TOOL_LABEL.other, STATE_WORD[sessionState(session)]]
  if (session.needs_you_count > 0) parts.push(`${session.needs_you_count} need you`)

  return (
    <Badge tone="neutral" className="gap-1 shrink-0">
      <Robot size={16} aria-hidden="true" />
      {parts.join(' · ')}
    </Badge>
  )
}
