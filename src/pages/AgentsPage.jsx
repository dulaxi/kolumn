import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { CaretRight, DotsThree, MagnifyingGlass, PauseCircle, Plus, Stop, WarningCircle } from '@phosphor-icons/react'
import { useAgentStore } from '../store/agentStore'
import { useAuthStore } from '../store/authStore'
import { useBoardStore } from '../store/boardStore'
import { useProjectsStore } from '../store/projectsStore'
import { useNow } from '../hooks/useNow'
import { useSessionBoardCards } from '../hooks/useSessionBoardCards'
import { TOOL_LABEL, activityState, groupSessions, sessionBoards, sessionHref, sessionState, visibleSessions } from '../store/agentSessions'
import { cardsDone, needsYouCards, needsYouGlyph, resumesText, sessionMinutes, sessionStatusText } from '../components/board/agentSessionFacts'
import { timelineLine } from '../components/board/agentTimelineLines'
import NeedsYouLine from '../components/board/NeedsYouLine'
import { LineIcon, LineText } from '../components/board/AgentTimeline'
import ChatRow from '../components/chat/ChatRow'
import ConnectAgentSetup, { CONNECT_INTRO } from '../components/agents/ConnectAgentSetup'
import { PageHeader } from '../components/layout/headerSlot'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import ListRow from '../components/ui/ListRow'
import Progress from '../components/ui/Progress'
import Menu from '../components/ui/Menu'
import Skeleton from '../components/ui/Skeleton'
import Input from '../components/ui/Input'
import InlineNotice from '../components/ui/InlineNotice'
import EmptyState from '../components/ui/EmptyState'
import Tooltip from '../components/ui/Tooltip'

// Same heading as the Threads list (claude.ai's Library day label).
const GROUP_LABEL = 'px-3 pb-1 text-footnote font-[450] text-[var(--text-secondary)]'

// "14 min", "2h", "3d": how long ago, without the "ago".
function span(ms) {
  const min = Math.max(1, Math.round(ms / 60000))
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  return h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`
}

function statusLine(session, state, now) {
  if (state === 'stopped' || state === 'done') {
    const at = Date.parse(session.ended_at || session.updated_at)
    return `${state === 'done' ? 'Done' : 'Stopped'} ${span(now - at)} ago`
  }
  if (state === 'waiting') {
    if (session.waiting_for) return session.waiting_for
    const n = session.needs_you_count
    return n === 1 ? '1 card needs you' : `${n} cards need you`
  }
  // Paused: why, then when it resumes ("Paused by a usage limit · resumes
  // 3:40 pm"); "Paused" stands in for a missing reason.
  if (state === 'paused') {
    const { reason, resumes } = pausedParts(session, now)
    return [reason, resumes].filter(Boolean).join(' · ')
  }
  if (state === 'error') {
    return [sessionStatusText(session, now), session.status_reason].filter(Boolean).join(' · ')
  }
  if (state === 'quiet') return `Quiet for ${span(now - Date.parse(session.updated_at))}`
  return session.now_doing || 'Working'
}

// A paused line's two parts: why ("Paused" for a missing reason) and when it
// resumes ("resumes 3:40 pm"), if known.
function pausedParts(session, now) {
  const resumes = resumesText(session, now)
  // The reason is a sentence the agent wrote; its full stop would sit before the dot.
  const reason = session.status_reason?.trim().replace(/\.+$/, '') || 'Paused'
  return { reason, resumes: resumes && `resumes ${resumes}` }
}

// A row opens up (SV3) while its session needs attention: it waits on you,
// is paused or in error, or has a failed card. A stopped session no longer
// calls you.
const OPEN_STATES = new Set(['waiting', 'paused', 'error'])
const opensUp = (session, state) => state !== 'stopped' && (OPEN_STATES.has(state) || session.failed_count > 0)

const NO_ROWS = []

// The agent's own lines start with a fixed word ("Edited", "Asked"), lowered
// after "Last:"; a note (its own words) and a line that starts with a
// person's name (a dismiss, a drag) keep theirs.
const lastLabel = (row, line) => (row.action === 'note' || line.actor ? line : { ...line, text: line.text[0].toLowerCase() + line.text.slice(1) })

// The opened part of a row: cards done, the first card that needs you, and
// the last thing the agent did. Cards come from the board store, loading the
// session's boards that aren't there yet.
function SessionDetails({ session, now }) {
  const navigate = useNavigate()
  const columns = useBoardStore((s) => s.columns)
  const allCards = useBoardStore((s) => s.cards)
  const activity = useAgentStore((s) => s.sessionActivity[session.id] || NO_ROWS)
  const currentUserId = useAuthStore((s) => s.user?.id)

  const { boardIds, cards, loaded } = useSessionBoardCards(session.id)

  // The last line follows the session's own writes.
  useEffect(() => {
    if (boardIds.length) useAgentStore.getState().fetchSessionActivity(session.id)
  }, [session.id, session.updated_at, boardIds])

  const counted = loaded && cards.length > 0
  const done = cardsDone(cards, columns)
  const flagged = needsYouCards(cards)[0]
  const minutes = sessionMinutes(session, now)

  const last = useMemo(() => {
    const newest = [...activity].sort((a, b) => (a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0))
    for (const row of newest) {
      const line = timelineLine(row, { currentUserId })
      if (line) return { row, line: lastLabel(row, line) }
    }
    return null
  }, [activity, currentUserId])

  const openCard = (card) => {
    useBoardStore.getState().setActiveBoard(card.board_id)
    navigate(`/boards?board=${card.board_id}`)
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('kolumn:open-card', { detail: { cardId: card.id } }))
    }, 100)
  }

  const glyph = flagged && needsYouGlyph(flagged)
  const lastCard = last && (allCards[last.row.card_id]?.title || last.row.meta?.card_title)
  const lastAt = last && format(parseISO(last.row.created_at), 'HH:mm')

  return (
    <div className="px-3 pb-3">
      {counted && (
        <Progress value={done} max={cards.length} size="sm" aria-label="Cards done" label={`${done} of ${cards.length} cards done`} />
      )}
      {(flagged || last) && (
        <div className="mt-2 -mx-2">
          {flagged && (
            <ListRow
              onClick={() => openCard(flagged)}
              icon={<glyph.Icon size={16} className={glyph.className} />}
              title={`${flagged.title} ${flagged.agent_failed ? 'failed' : 'needs you'}`}
              description={<NeedsYouLine card={flagged} rows={activity} now={now} />}
              trailing={<CaretRight size={16} />}
            />
          )}
          {last && (
            <ListRow
              icon={<LineIcon line={last.line} neutral="text-[var(--text-primary)]" />}
              title={<>Last: <LineText text={last.line.text} code={last.line.code} /></>}
              description={[lastCard, lastAt, minutes > 0 && `${minutes} min so far`].filter(Boolean).join(' · ')}
            />
          )}
        </div>
      )}
    </div>
  )
}

function SessionRow({ session, detail, to, open, now }) {
  const [menuOpen, setMenuOpen] = useState(false)
  // By the stored status: a done session with flagged cards reads as waiting,
  // but it has already ended.
  const canStop = session.status !== 'done' && session.status !== 'stopped'
  const menu = canStop ? (
    <Menu
      open={menuOpen}
      onOpenChange={setMenuOpen}
      placement="bottom-start"
      portal
      panelClassName="w-48"
      panel={
        <Menu.Item
          icon={<Stop />}
          onSelect={() => { setMenuOpen(false); useAgentStore.getState().markStopped(session.id) }}
        >
          Mark as stopped
        </Menu.Item>
      }
    >
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`More options for ${session.title}`}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((o) => !o)}
      >
        <DotsThree size={20} />
      </Button>
    </Menu>
  ) : null
  const row = <ChatRow title={session.title} detail={detail} to={to} menu={menu} menuOpen={menuOpen} />
  if (!open) return row
  return (
    <Card variant="outline" className="p-0 rounded-2xl mb-1">
      {row}
      <SessionDetails session={session} now={now} />
    </Card>
  )
}

export default function AgentsPage() {
  const navigate = useNavigate()
  const sessions = useAgentStore((s) => s.sessions)
  const loaded = useAgentStore((s) => s.loaded)
  const sessionsError = useAgentStore((s) => s.sessionsError)
  const boards = useBoardStore((s) => s.boards)
  const boardsLoading = useBoardStore((s) => s.loading)
  const projects = useProjectsStore((s) => s.projects)
  // Ticks so "Working" turns "Quiet for 11 min" while the page is open.
  const now = useNow(30000)

  // An agent that died without saying so is stopped once it has been silent a
  // day: checked when the sessions have loaded (on a hard load of /agents they
  // land after the first render).
  useEffect(() => { if (loaded) useAgentStore.getState().stopStale(Date.now()) }, [loaded])

  // Search, as the Threads page: an icon in the header, the field under it
  // on demand; it matches the title, the tool and the place.
  const [search, setSearch] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const searchRef = useRef(null)
  const showSearch = searchOpen || search.trim() !== ''
  useEffect(() => { if (searchOpen) searchRef.current?.focus() }, [searchOpen])
  const closeSearch = () => { setSearch(''); setSearchOpen(false) }

  const placeOf = (s) => (s.project_id && projects[s.project_id]?.name) || sessionBoards(s, boards)[0]?.name
  const visible = useMemo(() => visibleSessions(sessions, boards), [sessions, boards])
  const q = search.trim().toLowerCase()
  const groups = useMemo(() => {
    const hit = (s) => [s.title, TOOL_LABEL[s.tool] || TOOL_LABEL.other, placeOf(s)].some((t) => t && t.toLowerCase().includes(q))
    const shown = q ? Object.fromEntries(Object.entries(visible).filter(([, s]) => hit(s))) : visible
    return groupSessions(shown, now)
    // placeOf reads boards and projects, both listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, boards, projects, q, now])
  // Sessions show only with their boards, so boards still loading is loading
  // too (else the empty state flashes for someone who has sessions).
  const loading = (!loaded && Object.keys(sessions).length === 0) || boardsLoading

  // tool · status · place. A paused or failed session leads its status with
  // the matching glyph (SV3). A paused session keeps its pause in the line
  // even when cards need you (they show in the opened row below); only the
  // line changes, not its group.
  const detail = (s, rowState) => {
    const state = rowState === 'waiting' && activityState(s, now) === 'paused' ? 'paused' : rowState
    const place = placeOf(s)
    const tool = TOOL_LABEL[s.tool] || TOOL_LABEL.other
    const rest = [statusLine(s, state, now), place].filter(Boolean).join(' · ')
    const Icon = state === 'paused' ? PauseCircle : state === 'error' ? WarningCircle : null
    if (!Icon) return `${tool} · ${rest}`
    // The pause reads in the line's own secondary; an error is red.
    const tone = state === 'error' ? 'text-[var(--text-danger)]' : 'text-[var(--text-secondary)]'
    const glyph = <Icon size={16} aria-hidden="true" className={`inline-block align-[-3px] mr-1 ${tone}`} />
    if (state !== 'paused') return <>{tool} · {glyph}{rest}</>
    // Too narrow (a phone), the reason is cut, never when it resumes.
    const { reason, resumes } = pausedParts(s, now)
    const tail = [resumes, place].filter(Boolean).join(' · ')
    return (
      <span className="flex min-w-0">
        <span className="shrink-0 whitespace-pre">{tool} · {glyph}</span>
        <span className="truncate">{reason}</span>
        {tail && <span className="shrink-0 whitespace-pre">{` · ${tail}`}</span>}
      </span>
    )
  }

  const connect = () => navigate('/agents/connect')
  const hasAgents = Object.keys(visible).length > 0
  // A failed load with nothing to show says so, rather than offering the
  // setup to someone who may have agents (owner, 2026-12-17).
  const failed = !loading && sessionsError && !hasAgents
  const empty = !loading && !hasAgents

  return (
    <div className="w-full py-6">
      <PageHeader align="narrow">
        <h1 className="font-heading font-[425] text-page-title tracking-tight text-[var(--text-primary)]">Agents</h1>
        {!empty && (
        <div className="flex items-center gap-1 shrink-0">
          <Tooltip content="Search">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Search agents"
              aria-pressed={showSearch}
              onClick={() => (showSearch ? closeSearch() : setSearchOpen(true))}
              className={showSearch ? 'bg-[var(--color-mauve-cream)] hover:bg-[var(--color-mauve-cream)]' : undefined}
            >
              <MagnifyingGlass size={20} />
            </Button>
          </Tooltip>
          <Button size="sm" className="ml-2 max-sm:aspect-square max-sm:px-0" aria-label="Connect an agent" onClick={connect}>
            <Plus size={20} />
            <span className="max-sm:hidden">Connect an agent</span>
          </Button>
        </div>
        )}
      </PageHeader>

      {showSearch && !empty && (
        <div className="mb-4 max-w-sm">
          <Input
            ref={searchRef}
            leadingIcon={<MagnifyingGlass size={16} />}
            placeholder="Search agents"
            aria-label="Search agents field"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Escape') closeSearch() }}
          />
        </div>
      )}

      {loading ? (
        <div data-testid="agents-skeleton" className="flex flex-col">
          <Skeleton variant="line" className="w-16 mt-2 mb-3" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 flex flex-col justify-center gap-[var(--gap-xs)]">
              <Skeleton variant="line" className={i % 2 ? 'w-2/5' : 'w-3/5'} />
              <Skeleton variant="line" className="w-24" />
            </div>
          ))}
        </div>
      ) : groups.length > 0 ? (
        <div className="flex flex-col -mx-3">
          {groups.map((g, i) => (
            <Fragment key={g.key}>
              <h2 className={`${GROUP_LABEL} ${i === 0 ? 'pt-2' : 'pt-6'}`}>{g.label}</h2>
              {g.items.map((s) => {
                const state = sessionState(s, now)
                return (
                  <SessionRow
                    key={s.id}
                    session={s}
                    detail={detail(s, state)}
                    to={sessionHref(s, boards)}
                    open={opensUp(s, state)}
                    now={now}
                  />
                )
              })}
            </Fragment>
          ))}
        </div>
      ) : failed ? (
        <div className="max-w-xl">
          <InlineNotice
            variant="error"
            action={<Button variant="secondary" size="sm" onClick={() => useAgentStore.getState().fetchSessions()}>Try again</Button>}
          >
            Couldn’t load your agent sessions.
          </InlineNotice>
        </div>
      ) : hasAgents ? (
        <EmptyState icon={MagnifyingGlass} title="No matching sessions" />
      ) : (
        <div className="max-w-xl">
          <p className="mb-8 text-body text-[var(--text-secondary)]">{CONNECT_INTRO}</p>
          <ConnectAgentSetup
            footer={<p className="text-body text-[var(--text-secondary)]">When your agent starts, its session shows on this page.</p>}
          />
        </div>
      )}

    </div>
  )
}
