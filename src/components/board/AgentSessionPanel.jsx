import { useEffect, useMemo, useState } from 'react'
import { format, isSameDay, isValid, parseISO } from 'date-fns'
import {
  CaretRight, CheckSquare, Clock, Eye, Files, GitCommit, GitPullRequest, Hand, PauseCircle, Robot, Timer,
  WarningCircle, X, XCircle,
} from '@phosphor-icons/react'

import Button from '../ui/Button'
import ListRow from '../ui/ListRow'
import Tooltip from '../ui/Tooltip'
import { Stack } from '../ui/Stack'
import SectionTitle from '../projects/SectionTitle'
import AgentTimeline from './AgentTimeline'
import { agentSeconds, receipt } from './agentCard'
import { PANEL_HEADER, PANEL_SHELL, PANEL_TITLE } from './boardPanelStyles'
import { useBoardStore } from '../../store/boardStore'
import { useAgentStore } from '../../store/agentStore'
import { activityState, STATE_WORD, TOOL_LABEL } from '../../store/agentSessions'
import { useNow } from '../../hooks/useNow'
import { SESSION_PAGE_SIZE } from '../../constants/activity'

const MONO_NUM = 'font-mono text-caption tabular-nums'
const NO_ROWS = []

// A clock time, with the day when it isn't today; null when it isn't a date.
const when = (iso, now, clock) => {
  const d = iso ? parseISO(iso) : null
  if (!d || !isValid(d)) return null
  return format(d, isSameDay(d, now) ? clock : `MMM d, ${clock}`)
}
const updatedAt = (card) => Date.parse(card.updated_at || 0) || 0
const commitAt = (card) => Date.parse(card.agent_links?.commit?.at || 0) || updatedAt(card)

const Fact = ({ icon, label, value }) => (
  <ListRow
    icon={icon}
    title={<span className="text-[var(--text-secondary)]">{label}</span>}
    trailing={<span className="text-body text-[var(--text-primary)]">{value}</span>}
  />
)

// The card dialog opens from anywhere through this event (BoardsPage).
const openCard = (cardId) => window.dispatchEvent(new CustomEvent('kolumn:open-card', { detail: { cardId } }))

// One agent session, opened from the board badge (sandbox SV2, owner's pick
// 2026-12-16), in the board panel's shell: its status, facts, the cards that
// need you, the timeline across all its cards (each line naming its card) and
// its latest links. New activity streams in while it is open.
export default function AgentSessionPanel({ sessionId, onClose }) {
  const session = useAgentStore((s) => s.sessions[sessionId])
  const activity = useAgentStore((s) => s.sessionActivity[sessionId] || NO_ROWS)
  const fetchSessionActivity = useAgentStore((s) => s.fetchSessionActivity)
  const subscribeSessionActivity = useAgentStore((s) => s.subscribeSessionActivity)
  const boards = useBoardStore((s) => s.boards)
  const columns = useBoardStore((s) => s.columns)
  const allCards = useBoardStore((s) => s.cards)
  const now = useNow(30000)
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)

  const boardKey = useMemo(
    () => Object.values(boards).filter((b) => b.agent_session_id === sessionId).map((b) => b.id).join(','),
    [boards, sessionId],
  )
  const cards = useMemo(() => {
    const ids = new Set(boardKey.split(',').filter(Boolean))
    return Object.values(allCards).filter((c) => ids.has(c.board_id))
  }, [allCards, boardKey])

  // Fetch and listen again when the session gains or loses a board.
  useEffect(() => {
    if (!boardKey) return undefined
    let live = true
    fetchSessionActivity(sessionId).then((n) => { if (live) setHasMore(n === SESSION_PAGE_SIZE) })
    const off = subscribeSessionActivity(sessionId)
    return () => { live = false; off() }
  }, [sessionId, boardKey, fetchSessionActivity, subscribeSessionActivity])

  // The timeline names each line's card by its title today.
  const rows = useMemo(
    () => activity.map((r) => {
      const title = allCards[r.card_id]?.title
      return title ? { ...r, meta: { ...r.meta, card_title: title } } : r
    }),
    [activity, allCards],
  )

  const loadMore = async () => {
    if (!activity.length) return
    setLoadingMore(true)
    const oldest = activity.reduce((min, r) => (r.created_at < min ? r.created_at : min), activity[0].created_at)
    const n = await fetchSessionActivity(sessionId, { before: oldest })
    setHasMore(n === SESSION_PAGE_SIZE)
    setLoadingMore(false)
  }

  if (!session) return null

  const state = activityState(session, now)
  const reason = state === 'paused' || state === 'error' ? session.status_reason
    : state === 'waiting' ? session.waiting_for : null
  const resumes = state === 'paused' ? when(session.resumes_at, now, 'h:mm a') : null
  const statusText = resumes ? `Paused · resumes ${resumes}` : STATE_WORD[state]
  const StatusIcon = state === 'paused' ? PauseCircle : state === 'error' ? WarningCircle : null

  const started = when(session.started_at || session.created_at, now, 'HH:mm')
  const secs = cards.reduce((sum, c) => sum + agentSeconds(c, now), 0)
  const done = cards.filter((c) => columns[c.column_id]?.agent_role === 'done').length
  const work = cards.reduce((acc, c) => {
    const r = receipt(c)
    return r ? { files: acc.files + r.files, added: acc.added + r.added, removed: acc.removed + r.removed } : acc
  }, { files: 0, added: 0, removed: 0 })

  // Failed first (the red ring outranks the honey one), newest first within.
  const needsYou = cards
    .filter((c) => c.agent_failed || c.agent_needs_you)
    .sort((a, b) => (!!b.agent_failed - !!a.agent_failed) || updatedAt(b) - updatedAt(a))
  const byNewest = [...cards].sort((a, b) => updatedAt(b) - updatedAt(a))
  const prCard = byNewest.find((c) => c.agent_links?.pr)
  const commitCard = [...cards].filter((c) => c.agent_links?.commit).sort((a, b) => commitAt(b) - commitAt(a))[0]
  const pr = prCard?.agent_links.pr
  const commit = commitCard?.agent_links.commit
  const commitTime = commit ? when(commit.at, now, 'HH:mm') : null

  return (
    <aside aria-label="Agent session" className={`${PANEL_SHELL} flex flex-col overflow-hidden`}>
      <div className={PANEL_HEADER}>
        <h2 className={`${PANEL_TITLE} pl-2`}>{session.title}</h2>
        <Tooltip content="Close">
          <Button variant="ghost" size="icon-sm" aria-label="Close" onClick={onClose}>
            <X size={20} />
          </Button>
        </Tooltip>
      </div>

      <Stack gap="lg" className="flex-1 min-h-0 overflow-y-auto subtle-scrollbar p-4">
        <section aria-label="Status" className="flex items-start gap-2">
          {StatusIcon && (
            <StatusIcon
              size={16}
              aria-hidden="true"
              className={`mt-0.5 shrink-0 ${state === 'error' ? 'text-[var(--text-danger)]' : 'text-[var(--text-primary)]'}`}
            />
          )}
          <div className="min-w-0">
            <p className="text-body font-medium text-[var(--text-primary)]">{statusText}</p>
            {reason && <p className="text-footnote text-[var(--text-secondary)] break-words">{reason}</p>}
          </div>
        </section>

        <section aria-label="Session">
          <div className="-mx-2">
            <Fact icon={<Robot size={16} />} label="Tool" value={TOOL_LABEL[session.tool] || TOOL_LABEL.other} />
            {started && <Fact icon={<Clock size={16} />} label="Started" value={started} />}
            {secs > 0 && <Fact icon={<Timer size={16} />} label="Time" value={`${Math.max(1, Math.ceil(secs / 60))} min`} />}
            <Fact icon={<CheckSquare size={16} />} label="Cards done" value={`${done}/${cards.length}`} />
            {work.files > 0 && (
              <Fact
                icon={<Files size={16} />}
                label="Files"
                value={(
                  <span className={MONO_NUM}>
                    {work.files} · <span className="text-[var(--accent-lime-text)]">+{work.added}</span>{' '}
                    <span className="text-[var(--text-secondary)]">−{work.removed}</span>
                  </span>
                )}
              />
            )}
          </div>
        </section>

        {needsYou.length > 0 && (
          <section aria-label="Needs you">
            <SectionTitle>Needs you</SectionTitle>
            <div className="-mx-2">
              {needsYou.map((c) => {
                const Icon = c.agent_failed ? XCircle : c.agent_needs_you_kind === 'review' ? Eye : Hand
                return (
                  <ListRow
                    key={c.id}
                    onClick={() => openCard(c.id)}
                    icon={<Icon size={16} className={c.agent_failed ? 'text-[var(--text-danger)]' : 'text-[var(--text-warning)]'} />}
                    title={c.title}
                    description={c.agent_failed || c.agent_needs_you}
                    trailing={<CaretRight size={16} />}
                  />
                )
              })}
            </div>
          </section>
        )}

        <section aria-label="Activity">
          <SectionTitle>Activity</SectionTitle>
          <AgentTimeline rows={rows} showCard onMore={hasMore ? loadMore : undefined} loadingMore={loadingMore} />
        </section>

        {(pr || commit) && (
          <section aria-label="Links">
            <SectionTitle>Links</SectionTitle>
            <div className="-mx-2">
              {pr && (
                <ListRow
                  icon={<GitPullRequest size={16} />}
                  title={<span className="font-mono">#{pr.number}</span>}
                  description={pr.state ? `Pull request · ${pr.state}` : 'Pull request'}
                />
              )}
              {commit && (
                <ListRow
                  icon={<GitCommit size={16} />}
                  title={<span className="font-mono">{String(commit.sha).slice(0, 7)}</span>}
                  description={commitTime ? `Latest commit · ${commitTime}` : 'Latest commit'}
                />
              )}
            </div>
          </section>
        )}
      </Stack>
    </aside>
  )
}
