import {
  Bug, CheckCircle, CheckSquare, Clock, Code, FileText, Files, GitCommit, GitPullRequest,
  Hand, MagnifyingGlass, PaintBrush, Prohibit, RocketLaunch, TestTube, Timer, Wrench, X, XCircle,
} from '@phosphor-icons/react'
import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import CardVisual from '../../components/board/CardVisual'
import Avatar from '../../components/ui/Avatar'
import Button from '../../components/ui/Button'
import { CARD_CHIP } from '../../constants/buttonStyles'
import { LABEL_BG } from '../../utils/formatting'

// Throwaway comparison page: how an agent card could fill the kanban card's
// empty slots. Round 2: Now | B (work receipt) | B2 (B on the board's own
// card). A and C were dropped. Delete once the owner picks.
// Route: /sandbox/agent-cards.

// Kind of work → icon (the agent picks one from this fixed set).
const KIND = {
  code: Code, bug: Bug, design: PaintBrush, tests: TestTube,
  docs: FileText, research: MagnifyingGlass, config: Wrench, deploy: RocketLaunch,
}
// The same set as the names CardVisual's own icon box takes (card.icon).
const KIND_NAME = {
  code: 'Code', bug: 'Bug', design: 'PaintBrush', tests: 'TestTube',
  docs: 'FileText', research: 'MagnifyingGlass', config: 'Wrench', deploy: 'RocketLaunch',
}

// One landing-page redesign session. Every proposal renders the same data.
const COLUMNS = [
  {
    title: 'To do',
    role: 'todo',
    cards: [
      {
        id: 't1', kind: 'docs', title: 'Write the copy', agent: 'agent 3',
        labels: [{ text: 'content', color: 'pink' }, { text: 'src/landing', color: 'gray' }],
        desc: 'Headline, three benefit lines and the FAQ.', est: '~10 min',
        steps: [{ text: 'Headline' }, { text: 'Benefits' }, { text: 'FAQ' }],
      },
      {
        id: 't2', kind: 'deploy', title: 'Ship to staging', agent: 'Claude Code',
        labels: [{ text: 'infra', color: 'green' }], blocked: 'Blocked',
        desc: 'Waits on the checkout fix.', est: '~5 min',
        steps: [{ text: 'Build' }, { text: 'Deploy' }],
      },
    ],
  },
  {
    title: 'In progress',
    role: 'doing',
    cards: [
      {
        id: 'd1', kind: 'design', title: 'Sketch the new hero', agent: 'agent 2',
        labels: [{ text: 'frontend', color: 'blue' }],
        note: 'Editing Hero.jsx', elapsed: '12 min', files: 2, add: 86, del: 12,
        steps: [{ text: 'Desktop layout', done: true }, { text: 'Mobile screenshots' }, { text: 'Dark theme' }, { text: 'Hand-off notes' }],
        current: 1,
      },
      {
        id: 'd2', kind: 'code', title: 'Build the pricing table', agent: 'Codex',
        labels: [{ text: 'frontend', color: 'blue' }, { text: 'src/pricing', color: 'gray' }],
        note: 'Fixing the yearly toggle', elapsed: '25 min', failing: 2, files: 4, add: 210, del: 48,
        steps: [{ text: 'Table markup', done: true }, { text: 'Plan data', done: true }, { text: 'Yearly toggle' }],
        current: 2,
      },
      {
        id: 'd3', kind: 'bug', title: 'Fix checkout bug', agent: 'Claude Code',
        labels: [{ text: 'api', color: 'purple' }, { text: 'auth', color: 'orange' }],
        needs: 'Use Stripe or keep PayPal?', elapsed: '18 min', files: 3, add: 42, del: 9,
        steps: [{ text: 'Reproduce', done: true }, { text: 'Pick provider' }, { text: 'Patch' }],
        current: 1,
      },
    ],
  },
  {
    title: 'Done',
    role: 'done',
    cards: [
      {
        id: 'x1', kind: 'research', title: 'Audit the current page', agent: 'agent 2',
        labels: [{ text: 'frontend', color: 'blue' }],
        outcome: 'Found 6 issues: slow hero image, no mobile nav, unclear pricing.',
        took: '8 min', steps: [{ text: 'Lighthouse', done: true }, { text: 'Read copy', done: true }, { text: 'Write up', done: true }],
      },
      {
        id: 'x2', kind: 'tests', title: 'Add pricing tests', agent: 'Codex',
        labels: [{ text: 'src/pricing', color: 'gray' }],
        outcome: 'Added 12 tests for plan switching; all pass.',
        took: '11 min', passing: [12, 12], files: 3, add: 120, del: 34, pr: 42,
        steps: [{ text: 'Monthly', done: true }, { text: 'Yearly', done: true }, { text: 'Edge cases', done: true }, { text: 'CI', done: true }],
      },
      {
        id: 'x3', kind: 'config', title: 'Tidy the Tailwind config', agent: 'Claude Code',
        labels: [{ text: 'config', color: 'yellow' }],
        outcome: 'Removed 9 unused tokens; build passes.',
        took: '4 min', files: 1, add: 3, del: 27, commit: 'a1b2c3d',
        steps: [{ text: 'Find unused', done: true }, { text: 'Remove', done: true }],
      },
    ],
  },
]

const noop = () => {}
const stepsDone = (c) => c.steps.filter((s) => s.done).length

// ── Shared card parts, copied from CardVisual ───────────────────────────

const SHELL = 'relative w-full flex flex-col gap-3 rounded-2xl border p-3.5 text-left bg-[var(--surface-card)] border-[var(--color-mist)]'
const WORKING = 'outline-2 outline-[var(--border-mark)] -outline-offset-2 opacity-75'
const NEEDS_YOU = 'outline-2 outline-[var(--text-warning)] -outline-offset-2'

function Shell({ card, role, children }) {
  const ring = card.needs ? NEEDS_YOU : role === 'doing' ? WORKING : ''
  return <div className={`${SHELL} ${ring}`}>{children}</div>
}

function Labels({ labels, quiet }) {
  if (!labels?.length) return null
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-caption text-[var(--text-secondary)] min-w-0">
      {labels.map((l) => quiet ? (
        <span key={l.text} className="lowercase">/{l.text}</span>
      ) : (
        <span key={l.text} className={`text-caption font-medium py-px px-1.5 rounded-md lowercase ${LABEL_BG[l.color] || LABEL_BG.gray}`}>
          {l.text}
        </span>
      ))}
    </div>
  )
}

function TopRow({ card, role, quietLabels }) {
  const Icon = KIND[card.kind] || FileText
  const done = role === 'done'
  return (
    <div className={`flex items-center gap-2.5${card.needs ? ' pr-6' : ''}`}>
      <span className="flex w-9 h-9 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-raised)]">
        <Icon size={20} className="text-[var(--text-primary)]" />
      </span>
      <div className="flex min-w-0 grow flex-col gap-0.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className={`text-body font-[450] flex-1 min-w-0 break-words ${done ? 'text-[var(--text-muted)] line-through' : 'text-[var(--text-primary)]'}`}>
            {card.title}
          </span>
          <CheckCircle className={`w-[18px] h-[18px] shrink-0 ${done ? 'text-[var(--accent-lime-text)]' : 'text-[var(--text-secondary)]'}`} />
        </div>
        <Labels labels={card.labels} quiet={quietLabels} />
      </div>
    </div>
  )
}

function NeedsYou({ card }) {
  if (!card.needs) return null
  return (
    <>
      <p className="-mt-1 flex items-start gap-1.5 text-footnote text-[var(--text-warning)] break-words">
        <Hand size={16} className="mt-px shrink-0" aria-hidden="true" />
        <span className="min-w-0">{card.needs}</span>
      </p>
      <span className="absolute right-2 top-2 z-10 flex">
        <Button variant="ghost" size="icon-xs" aria-label="Dismiss" className="text-[var(--text-secondary)]">
          <X size={16} />
        </Button>
      </span>
    </>
  )
}

function Note({ card, role }) {
  if (role !== 'doing' || !card.note || card.needs) return null
  return <p className="-mt-1 text-footnote text-[var(--text-secondary)] break-words">{card.note}</p>
}

// Footer chips.
function HealthChip({ card }) {
  if (card.failing) {
    return (
      <span className={CARD_CHIP}>
        <XCircle size={16} weight="fill" className="shrink-0 text-[var(--notice-error-text)]" />
        {card.failing} failing
      </span>
    )
  }
  if (card.passing) {
    return (
      <span className={`${CARD_CHIP} tabular-nums`}>
        <CheckCircle size={16} weight="fill" className="shrink-0 text-[var(--accent-lime-text)]" />
        {card.passing[0]}/{card.passing[1]}
      </span>
    )
  }
  if (card.blocked) {
    return (
      <span className={CARD_CHIP}>
        <Prohibit size={16} className="shrink-0" />
        {card.blocked}
      </span>
    )
  }
  return null
}

function TimeChip({ card, role }) {
  if (role === 'todo') {
    // Clock = an estimate; Timer = running (In progress) or taken (Done).
    return <span className={CARD_CHIP}><Clock size={16} className="shrink-0" />{card.est}</span>
  }
  const text = role === 'done' ? card.took : card.elapsed
  return <span className={`${CARD_CHIP} tabular-nums`}><Timer size={16} className="shrink-0" />{text}</span>
}

function StepsChip({ card }) {
  const n = stepsDone(card)
  const all = n === card.steps.length
  return (
    <span className={`${CARD_CHIP} tabular-nums`}>
      <CheckSquare size={16} className={`shrink-0 ${all ? 'text-[var(--accent-lime-text)]' : ''}`} />
      {n}/{card.steps.length}
    </span>
  )
}

function AgentMark({ name }) {
  return (
    <span className="flex">
      <span className="sr-only">{name}</span>
      <span aria-hidden="true"><Avatar name={name} size="sm" ringed /></span>
    </span>
  )
}

function Footer({ card, role, health = true }) {
  return (
    <div className="flex items-center justify-between gap-2 text-caption text-[var(--text-muted)]">
      <div className="flex items-center gap-1 whitespace-nowrap">
        {health && <HealthChip card={card} />}
        <TimeChip card={card} role={role} />
        <StepsChip card={card} />
      </div>
      <AgentMark name={card.agent} />
    </div>
  )
}

// ── B · Work receipt ────────────────────────────────────────────────────

function Receipt({ card }) {
  if (!card.files) return null
  const sep = <span aria-hidden="true">·</span>
  return (
    <div className="flex items-center gap-1.5 pt-2.5 border-t border-[var(--border-subtle)] font-mono text-caption tabular-nums text-[var(--text-secondary)]">
      <Files size={16} className="shrink-0" />
      <span>{card.files} {card.files === 1 ? 'file' : 'files'}</span>
      {sep}
      <span className="text-[var(--accent-lime-text)]">+{card.add}</span>
      <span>−{card.del}</span>
      {card.pr && (<>{sep}<GitPullRequest size={16} className="shrink-0" /><span>#{card.pr}</span></>)}
      {card.commit && (<>{sep}<GitCommit size={16} className="shrink-0" /><span>{card.commit}</span></>)}
    </div>
  )
}

function CardB({ card, role }) {
  return (
    <Shell card={card} role={role}>
      <TopRow card={card} role={role} />
      {role === 'done' && <p className="line-clamp-2 text-footnote text-[var(--text-primary)] break-words">{card.outcome}</p>}
      {role === 'todo' && <p className="line-clamp-2 text-footnote text-[var(--text-secondary)] break-words">{card.desc}</p>}
      <Footer card={card} role={role} />
      <Note card={card} role={role} />
      <NeedsYou card={card} />
      <Receipt card={card} />
    </Shell>
  )
}

// ── B2 · B on the board's own card ───────────────────────────────────────
// The real CardVisual draws everything it has a slot for: kind icon (icon
// box), labels (its outline 'alt' style), outcome (description), checklist chip,
// agent (assignee avatar), note, needs-you ring and line, working mark. The
// card has no slot for time, tests or the receipt, so those three are
// portalled into its own DOM: the chips at the head of its footer's chip
// group (CARD_CHIP, 16px icon, as its date and flag chips), the receipt at
// the foot of its root (so the ring and the mark wrap it too).

function B2Chips({ card, role }) {
  return (
    <>
      {card.failing && (
        <span className={CARD_CHIP}>
          <XCircle size={16} weight="fill" className="shrink-0 text-[var(--color-copper)]" />
          {card.failing} failing
        </span>
      )}
      {card.passing && (
        <span className={CARD_CHIP}>
          <CheckCircle size={16} weight="fill" className="shrink-0 text-[var(--accent-lime-text)]" />
          {card.passing[0]}/{card.passing[1]}
        </span>
      )}
      {card.blocked && (
        <span className={CARD_CHIP}>
          <Prohibit size={16} weight="regular" className="shrink-0" />
          {card.blocked}
        </span>
      )}
      <span className={CARD_CHIP}>
        {role === 'todo'
          ? <Clock size={16} weight="regular" className="shrink-0" />
          : <Timer size={16} weight="regular" className="shrink-0" />}
        {role === 'todo' ? card.est : role === 'done' ? card.took : card.elapsed}
      </span>
    </>
  )
}

function CardB2({ card, role }) {
  const host = useRef(null)
  const [slots, setSlots] = useState(null)
  useLayoutEffect(() => {
    const root = host.current.firstElementChild
    const group = root.querySelector('.justify-between.text-caption')?.firstElementChild
    const chips = document.createElement('span')
    chips.style.display = 'contents'
    group?.prepend(chips)
    const receipt = document.createElement('div')
    receipt.style.display = 'contents'
    root.append(receipt)
    setSlots({ chips, receipt })
    return () => { chips.remove(); receipt.remove() }
  }, [])
  return (
    <div ref={host}>
      <CardVisual
        card={{
          id: card.id,
          title: card.title,
          icon: KIND_NAME[card.kind],
          description: role === 'done' ? card.outcome : role === 'todo' ? card.desc : '',
          priority: 'medium',
          completed: role === 'done',
          checklist: card.steps.map((s, i) => ({ id: `${card.id}-${i}`, text: s.text, done: !!s.done })),
          assignees: [card.agent],
          agent_note: card.note || null,
          agent_needs_you: card.needs || null,
        }}
        interactive={false}
        labels={card.labels}
        labelStyle="alt"
        toggleLabelStyle={noop}
        watchers={[]}
        onClick={noop}
        agentDoing={role === 'doing'}
      />
      {slots && createPortal(<B2Chips card={card} role={role} />, slots.chips)}
      {slots && createPortal(<Receipt card={card} />, slots.receipt)}
    </div>
  )
}

// ── Now: today's real card, fed what an agent writes today ──────────────

function toNowCard(card, role) {
  return {
    id: card.id,
    title: card.title,
    description: role === 'todo' ? card.desc : '',
    priority: 'medium',
    completed: role === 'done',
    checklist: card.steps.map((s, i) => ({ id: `${card.id}-${i}`, text: s.text, done: !!s.done })),
    assignees: [card.agent],
    agent_note: card.note || null,
    agent_needs_you: card.needs || null,
  }
}

function CardNow({ card, role }) {
  return (
    <CardVisual
      card={toNowCard(card, role)}
      interactive={false}
      labels={[]}
      watchers={[]}
      onClick={noop}
      agentDoing={role === 'doing'}
    />
  )
}

// ── Page ────────────────────────────────────────────────────────────────

function MiniBoard({ Card }) {
  return (
    <div className="flex items-start gap-4">
      {COLUMNS.map((col) => (
        <div key={col.title} className="flex w-[280px] shrink-0 flex-col">
          <div className="flex items-baseline gap-2 px-0.5 pb-3">
            <h3 className="text-body font-semibold text-[var(--text-primary)]">{col.title}</h3>
            <span className="text-caption tabular-nums text-[var(--text-muted)]">{col.cards.length}</span>
          </div>
          <div className="flex flex-col gap-2">
            {col.cards.map((c) => <Card key={c.id} card={c} role={col.role} />)}
          </div>
        </div>
      ))}
    </div>
  )
}

const SECTIONS = [
  {
    id: 'now',
    title: 'Now · today’s agent card',
    caption: 'The real CardVisual: default icon, no labels, checklist count, assignee avatar; the note and the question are the only agent lines.',
    Card: CardNow,
  },
  {
    id: 'b',
    title: 'B · Work receipt',
    caption: 'A, plus a mono receipt at the foot: files touched, +added −removed, PR or commit. Done cards lead with the outcome in primary text.',
    Card: CardB,
  },
  {
    id: 'b2',
    title: 'B2 · B on the board’s own card',
    caption: 'The real card face: outline labels (the board’s third label style), kind icon, outcome as description, checklist and assignee as today. Added in its footer: tests (12/12 or 2 failing), blocked, time (clock ~10 min estimate; timer running or took). B’s mono receipt at the foot.',
    Card: CardB2,
  },
]

export default function AgentCardsSandbox() {
  return (
    <div className="min-h-screen bg-[var(--surface-page)] p-8 text-[var(--text-primary)]">
      <h1 className="mb-8 text-heading">Agent cards: round 2</h1>
      <div className="flex flex-col gap-12">
        {SECTIONS.map(({ id, title, caption, Card }) => (
          <section key={id} id={`proposal-${id}`} className="w-fit p-4 -m-4">
            <h2 className="text-body font-medium">{title}</h2>
            <p className="mt-1 mb-4 max-w-[872px] text-footnote text-[var(--text-secondary)]">{caption}</p>
            <MiniBoard Card={Card} />
          </section>
        ))}
        <section id="proposal-compare" className="w-fit p-4 -m-4">
          <h2 className="text-body font-medium">Side by side · In progress, then Done</h2>
          <p className="mt-1 mb-4 max-w-[872px] text-footnote text-[var(--text-secondary)]">The same cards in each version.</p>
          <div className="flex items-start gap-4">
            {SECTIONS.map(({ id, title, Card }) => (
              <div key={id} className="flex w-[280px] shrink-0 flex-col">
                <h3 className="px-0.5 pb-3 text-body font-semibold text-[var(--text-primary)]">{title.split(' · ')[0]}</h3>
                <div className="flex flex-col gap-2">
                  {COLUMNS.filter((c) => c.role !== 'todo').flatMap((col) =>
                    col.cards.map((c) => <Card key={c.id} card={c} role={col.role} />))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
