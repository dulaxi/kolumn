import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bug, Calendar, ClipboardText, Columns, Lightning, MagnifyingGlass, Plus, Sparkle } from '@phosphor-icons/react'

import { capture } from '../lib/observability'
import { useAuthStore } from '../store/authStore'
import { useBoardStore } from '../store/boardStore'
import { useChatStore } from '../store/chatStore'
import ChatInput from '../components/chat/ChatInput'
import FreePlanPill from '../components/layout/FreePlanPill'
import PixelKlay from '../components/klay/PixelKlay'
import { getGreetingSlot, pickGreeting, pickKlay } from '../utils/greeting'
import Button from '../components/ui/Button'
import { triggerCreateBoard } from '../utils/createBoardEvent'

const ACTIONS = [
  { label: 'Create a card', icon: Plus, prompt: 'Create a card: ' },
  { label: 'Find a task', icon: MagnifyingGlass, prompt: 'Find tasks where ' },
  { label: 'Plan my week', icon: Calendar, prompt: 'Plan my week.' },
  { label: 'Stand-up notes', icon: ClipboardText, prompt: 'Draft stand-up notes from my recent activity.' },
]

const TEMPLATES = [
  {
    id: 'simple',
    name: 'Simple',
    icon: Columns,
    columns: ['To Do', 'In Progress', 'Done'],
  },
  {
    id: 'bug-tracker',
    name: 'Bug Tracker',
    icon: Bug,
    columns: ['Reported', 'In Review', 'Fixing', 'Resolved'],
  },
  {
    id: 'sprint',
    name: 'Sprint',
    icon: Lightning,
    columns: ['Backlog', 'To Do', 'In Progress', 'Review', 'Done'],
  },
]

export default function DashboardPage() {
  const navigate = useNavigate()
  const profile = useAuthStore((s) => s.profile)
  const fullName = profile?.display_name || ''
  // Nickname (settings → Display name) wins; else first word of the full name
  const firstName = profile?.nickname || fullName.split(' ')[0] || 'there'

  // One clock read drives both the words and Klay's posture.
  const slot = getGreetingSlot(new Date().getHours())

  const setActiveBoard = useBoardStore((s) => s.setActiveBoard)
  const addBoard = useBoardStore((s) => s.addBoard)
  const createConversation = useChatStore((s) => s.createConversation)
  const addMessage = useChatStore((s) => s.addMessage)
  const sendMessage = useChatStore((s) => s.sendMessage)

  useEffect(() => { capture('feature_used', { feature: 'home' }) }, [])

  const handleSubmit = (text) => {
    if (!text) return
    const convId = createConversation('New chat')
    addMessage(convId, { role: 'user', text })
    navigate(`/chat/${convId}`)
    sendMessage(convId, text)
  }

  const handleNewBoard = () => triggerCreateBoard()

  const handleCreateFromTemplate = async (template) => {
    const newBoardId = await addBoard(template.name, null, template.columns)
    if (newBoardId) {
      setActiveBoard(newBoardId)
      navigate('/boards')
    }
  }

  return (
    <div className="w-full h-full flex flex-col items-center gap-7 pt-[10vh] md:pt-[18vh] px-4 md:px-8">
      <FreePlanPill />
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-6">

        {/* Greeting */}
        <div className="w-full flex justify-center">
          <div className="flex items-center text-[var(--text-primary)]" style={{ gap: '0.3em', fontFamily: 'var(--font-logo)', fontWeight: 400, lineHeight: 1.2, fontSize: 'clamp(1.75rem, 1.2rem + 1.5vw, 2rem)' }}>
            {/* 1em: the mark is the greeting's own size at every width (claude.ai). */}
            <Sparkle size="1em" weight="fill" className="shrink-0 text-[var(--accent-sparkle)]" />
            <span className="whitespace-nowrap select-none">{pickGreeting(slot)}, <span className="text-[var(--color-logo)]">{firstName}</span></span>
          </div>
        </div>

        {/* Chat input — Klay perches on its shoulder, reading the same
            clock as the greeting words. The input's top edge is his FLOOR: BASE feet (grid rows 0-7,
            8×6px at scale 6) sit flush on it via -top-12, and the card is
            painted in front of him (it comes later in the DOM with its own
            positioning context), so bobbing frames dip BEHIND the edge
            instead of sliding onto the control. pointer-events-none: he
            never costs a click. mt-8 on top of the parent's gap-6 gives
            the greeting and Klay separate vertical bands: he stands 48px
            (8 grid rows × 6px) above the input, so the 56px total gap
            means no greeting line + name, however long, can reach him. */}
        <div className="w-full relative mt-8">
          <PixelKlay
            animation={pickKlay(slot)}
            scale={6}
            label={`Klay (${slot})`}
            className="absolute right-8 -top-12 pointer-events-none select-none"
          />
          <div className="relative">
            <ChatInput onSend={handleSubmit} docked={false} />
          </div>
        </div>

        {/* Kanban-action pills */}
        <div className="w-full">
          <ul className="flex flex-wrap justify-center gap-2" aria-label="Quick actions">
            {ACTIONS.map(({ label, icon: Icon, prompt }) => (
              <li key={label}>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleSubmit(prompt)}
                  className="!bg-[var(--surface-page)]"
                >
                  <Icon className="w-4 h-4 text-[var(--text-muted)] -ml-0.5" />
                  <span className="whitespace-nowrap">{label}</span>
                </Button>
              </li>
            ))}
          </ul>
        </div>

        {/* Board templates — claude.ai's "Recent" cards (measured
            2026-12-07): a muted 14px label with a ghost "View all" on one
            28px line, then r12 cards: a preview on the raised surface over
            a 40px row of 14px title + 13px muted meta. */}
        <section className="w-full mt-6" aria-labelledby="dash-templates">
          <div className="flex items-center justify-between h-7 mb-2">
            <h2 id="dash-templates" className="text-sm font-[450] text-[var(--text-muted)]">Start a board</h2>
            <Button variant="ghost" size="sm" className="-mr-2.5" onClick={() => navigate('/boards')}>
              {/* Muted like claude.ai's "View all"; the span wins over the
                  ghost variant's ink without a CSS-order fight. */}
              <span className="text-[var(--text-muted)]">All boards</span>
            </Button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {TEMPLATES.map((t) => (
              <TemplateCard
                key={t.id}
                title={t.name}
                meta={<><Columns size={14} />{t.columns.length}</>}
                metaLabel={`${t.columns.length} columns`}
                onClick={() => handleCreateFromTemplate(t)}
                preview={
                  <div className="flex h-full gap-1">
                    {t.columns.map((c, i) => (
                      <div key={c} className="flex-1 min-w-0 rounded-t-md bg-[var(--surface-card)] p-1 flex flex-col gap-1">
                        {Array.from({ length: Math.max(1, 3 - (i % 3)) }).map((_, j) => (
                          <div key={j} className="h-2.5 rounded-sm bg-[var(--surface-raised)]" />
                        ))}
                      </div>
                    ))}
                  </div>
                }
              />
            ))}
            <TemplateCard
              title="New board"
              onClick={handleNewBoard}
              preview={
                <div className="flex h-full items-center justify-center text-[var(--text-muted)]">
                  <Plus size={20} />
                </div>
              }
            />
          </div>
        </section>

      </div>
    </div>
  )
}

function TemplateCard({ title, meta, metaLabel, preview, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={metaLabel ? `${title}, ${metaLabel}` : title}
      className="group flex flex-col overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] text-left cursor-pointer transition-colors hover:border-[var(--color-mist)]"
    >
      <div className="h-[88px] bg-[var(--surface-raised)] px-3 pt-3">{preview}</div>
      <div className="flex h-10 items-center justify-between gap-2 px-3">
        <span className="min-w-0 truncate text-sm text-[var(--text-primary)]">{title}</span>
        {meta && <span aria-hidden="true" className="shrink-0 flex items-center gap-1 text-[13px] tabular-nums text-[var(--text-muted)]">{meta}</span>}
      </div>
    </button>
  )
}
