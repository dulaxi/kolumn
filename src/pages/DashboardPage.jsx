import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bug, Calendar, ClipboardText, Columns, Lightning, MagnifyingGlass, Plus, Sparkle } from '@phosphor-icons/react'

import { capture } from '../lib/observability'
import { useAuthStore } from '../store/authStore'
import { useBoardStore } from '../store/boardStore'
import { useChatStore } from '../store/chatStore'
import ChatInput from '../components/chat/ChatInput'
import FreePlanPill from '../components/layout/FreePlanPill'
import PixelKlay from '../components/klay/PixelKlay'
import { getGreetingSlot, pickGreeting, pickKlay, DASHBOARD_KLAY_PX } from '../utils/greeting'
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
    const convId = createConversation('New thread')
    addMessage(convId, { role: 'user', text })
    navigate(`/threads/${convId}`)
    sendMessage(convId, text)
  }

  const handleNewBoard = () => triggerCreateBoard()

  // One board per click: a second click while the first is still creating
  // is ignored, so a double click doesn't make two boards (audit DS24).
  // addBoard shows its own error toast when it fails.
  const creatingRef = useRef(false)
  const handleCreateFromTemplate = async (template) => {
    if (creatingRef.current) return
    creatingRef.current = true
    try {
      const newBoardId = await addBoard(template.name, null, template.columns)
      if (newBoardId) {
        setActiveBoard(newBoardId)
        navigate('/boards')
      }
    } finally {
      creatingRef.current = false
    }
  }

  return (
    // claude.ai's home placement (measured 2026-12-09 at 14 window sizes).
    // Not centred: the greeting sits at a share of the window height —
    // 28vh (32vh once the window is 850px+ tall), never above 192px from the
    // top bar until the window is too short for it, then the page scrolls —
    // and the composer follows it, landing just below the middle. Narrower
    // than 768px the greeting rides higher (10vh + 28px); narrower than
    // 640px the composer docks to the bottom and the board tiles sit above
    // it, like Claude's phone layout.
    <div className="w-full h-full min-h-full flex flex-col items-center gap-7 px-4 md:px-8 pt-[calc(10vh_+_28px)] md:pt-[calc(max(28vh_+_9px,min(192px,100vh_-_272px))_+_12px)] [@media(min-width:768px)_and_(min-height:850px)]:pt-[calc(32vh_+_21px)]">
      <FreePlanPill />
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-6 max-sm:flex-[1_0_auto]">

        {/* Greeting — fades in over 300ms (pick 10, 2026-12-10). */}
        <div className="animate-greeting-in w-full flex justify-center">
          {/* A greeting that doesn't fit wraps before the name (max-w-full +
              min-w-0), and a name too long for its own line truncates
              (inline-block truncate), so nothing runs off a phone (final
              review). Desktop renders exactly as the one-line version. */}
          {/* The page's h1 (audit A18): Home has no title row, so the
              greeting is its heading. Same classes, so the same look. */}
          <h1 className="flex items-center max-w-full min-w-0 text-hero text-[var(--text-primary)]" style={{ gap: '0.3em', fontFamily: 'var(--font-logo)', fontWeight: 400 }}>
            {/* 1em: the mark is the greeting's own size at every width (claude.ai). */}
            <Sparkle size="1em" weight="fill" aria-hidden="true" className="shrink-0 text-[var(--accent-sparkle)]" />
            <span className="min-w-0 select-none">{pickGreeting(slot)}, <span className="inline-block max-w-full truncate align-top text-[var(--color-logo)]">{firstName}</span></span>
          </h1>
        </div>

        {/* Chat input — Klay perches on its shoulder, reading the same
            clock as the greeting words. He stands flush on the input's top edge (bottom-full, no
            margin: an 8px gap read as floating): every Klay frame puts his
            feet on the canvas's bottom row, so taller scene frames grow
            upward and never shift him.
            pointer-events-none: he never costs a click. mt-12 on top of the
            parent's gap-6 keeps the greeting and Klay in separate vertical
            bands: at px 2 the dashboard canvas is 56px tall, inside the 72px
            gap with 16px clear. */}
        <div className="w-full relative mt-12 max-sm:order-last max-sm:mt-auto max-sm:sticky max-sm:bottom-0 max-sm:z-[2] max-sm:pb-3 max-sm:bg-[var(--surface-page)]">
          <PixelKlay
            animation={pickKlay(slot)}
            px={DASHBOARD_KLAY_PX}
            label={`Klay (${slot})`}
            className="absolute right-8 bottom-full pointer-events-none select-none"
          />
          <div className="relative">
            <ChatInput onSend={handleSubmit} docked={false} />
          </div>
        </div>

        {/* Kanban-action pills */}
        {/* Hidden on phones, where the composer docks to the bottom: a dock
            carrying four pills would cover half the screen. */}
        <div className="w-full max-sm:hidden">
          <ul className="flex flex-wrap justify-center gap-2" aria-label="Quick actions">
            {ACTIONS.map(({ label, icon: Icon, prompt }) => (
              <li key={label}>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleSubmit(prompt)}
                  className="!bg-[var(--surface-page)]"
                >
                  <Icon className="w-5 h-5 text-[var(--text-secondary)] -ml-0.5" />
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
            <h2 id="dash-templates" className="text-body font-[450] text-[var(--text-muted)]">Start a board</h2>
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
                meta={<><Columns size={16} />{t.columns.length}</>}
                metaLabel={`${t.columns.length} columns`}
                onClick={() => handleCreateFromTemplate(t)}
                preview={
                  <div className="flex h-full gap-1">
                    {t.columns.map((c, i) => (
                      <div key={c} className="flex-1 min-w-0 rounded-t-md bg-[var(--surface-card)] p-1 flex flex-col gap-1">
                        {Array.from({ length: Math.max(1, 3 - (i % 3)) }).map((_, j) => (
                          <div key={j} className="h-2.5 rounded-md bg-[var(--surface-raised)]" />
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
                <div className="flex h-full items-center justify-center text-[var(--text-primary)]">
                  <Plus />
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
      className="group flex flex-col overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] text-left cursor-pointer transition-colors duration-[var(--dur-hover)] ease-hover hover:border-[var(--color-mist)]"
    >
      <div className="h-[88px] bg-[var(--surface-raised)] px-3 pt-3">{preview}</div>
      <div className="flex h-10 items-center justify-between gap-2 px-3">
        <span className="min-w-0 truncate text-body text-[var(--text-primary)]">{title}</span>
        {meta && <span aria-hidden="true" className="shrink-0 flex items-center gap-1 text-footnote leading-[inherit] tabular-nums text-[var(--text-muted)]">{meta}</span>}
      </div>
    </button>
  )
}
