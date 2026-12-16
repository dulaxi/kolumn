import { Fragment, useEffect, useMemo, useState } from 'react'
import { DotsThree, Plus, Stop } from '@phosphor-icons/react'
import { useAgentStore } from '../store/agentStore'
import { useBoardStore } from '../store/boardStore'
import { useProjectsStore } from '../store/projectsStore'
import { useNow } from '../hooks/useNow'
import { TOOL_LABEL, groupSessions, sessionBoards, sessionHref, sessionState, visibleSessions } from '../store/agentSessions'
import ChatRow from '../components/chat/ChatRow'
import ConnectAgentDialog from '../components/agents/ConnectAgentDialog'
import { PageHeader } from '../components/layout/headerSlot'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import Menu from '../components/ui/Menu'
import Skeleton from '../components/ui/Skeleton'
import Presence from '../components/ui/presence'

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
  if (state === 'quiet') return `Quiet for ${span(now - Date.parse(session.updated_at))}`
  return session.now_doing || 'Working'
}

function SessionRow({ session, detail, to }) {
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
  return <ChatRow title={session.title} detail={detail} to={to} menu={menu} menuOpen={menuOpen} />
}

export default function AgentsPage() {
  const sessions = useAgentStore((s) => s.sessions)
  const loaded = useAgentStore((s) => s.loaded)
  const boards = useBoardStore((s) => s.boards)
  const boardsLoading = useBoardStore((s) => s.loading)
  const projects = useProjectsStore((s) => s.projects)
  const [connectOpen, setConnectOpen] = useState(false)
  // Ticks so "Working" turns "Quiet for 11 min" while the page is open.
  const now = useNow(30000)

  // An agent that died without saying so is stopped once it has been silent a
  // day: checked when the sessions have loaded (on a hard load of /agents they
  // land after the first render).
  useEffect(() => { if (loaded) useAgentStore.getState().stopStale(Date.now()) }, [loaded])

  const groups = useMemo(() => groupSessions(visibleSessions(sessions, boards), now), [sessions, boards, now])
  // Sessions show only with their boards, so boards still loading is loading
  // too (else the empty state flashes for someone who has sessions).
  const loading = (!loaded && Object.keys(sessions).length === 0) || boardsLoading

  const detail = (s) => {
    const place = (s.project_id && projects[s.project_id]?.name) || sessionBoards(s, boards)[0]?.name
    return [TOOL_LABEL[s.tool] || TOOL_LABEL.other, statusLine(s, sessionState(s, now), now), place].filter(Boolean).join(' · ')
  }

  const connect = () => setConnectOpen(true)

  return (
    <div className="w-full py-6">
      <PageHeader align="narrow">
        <h1 className="font-heading font-[425] text-page-title tracking-tight text-[var(--text-primary)]">Agents</h1>
        <div className="flex items-center gap-1 shrink-0">
          <Button size="sm" className="max-sm:aspect-square max-sm:px-0" aria-label="Connect an agent" onClick={connect}>
            <Plus size={20} />
            <span className="max-sm:hidden">Connect an agent</span>
          </Button>
        </div>
      </PageHeader>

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
              {g.items.map((s) => (
                <SessionRow key={s.id} session={s} detail={detail(s)} to={sessionHref(s, boards)} />
              ))}
            </Fragment>
          ))}
        </div>
      ) : (
        <EmptyState
          klay="blueprint"
          klayLabel="Klay drafting a board"
          title="Watch your agents work"
          body="Connect Claude Code or Codex, then ask it to track its work in Kolumn."
          action={<Button onClick={connect}>Connect an agent</Button>}
        />
      )}

      <Presence value={connectOpen}>
        {(_, shown) => <ConnectAgentDialog open={shown} onClose={() => setConnectOpen(false)} />}
      </Presence>
    </div>
  )
}
