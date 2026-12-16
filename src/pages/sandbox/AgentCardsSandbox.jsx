import {
  Bug, CheckCircle, CheckSquare, Clock, Code, FileText, Files, GitCommit, GitPullRequest,
  Hand, MagnifyingGlass, PaintBrush, Prohibit, RocketLaunch, TestTube, Timer, Wrench, X, XCircle,
} from '@phosphor-icons/react'
import CardVisual from '../../components/board/CardVisual'
import Avatar from '../../components/ui/Avatar'
import Button from '../../components/ui/Button'
import Progress from '../../components/ui/Progress'
import { CARD_CHIP } from '../../constants/buttonStyles'
import { LABEL_BG } from '../../utils/formatting'

// Throwaway comparison page: three ways an agent card could fill the kanban
// card's empty slots. Delete once the owner picks. Route: /sandbox/agent-cards.

// Kind of work → icon (the agent picks one from this fixed set).
const KIND = {
  code: Code, bug: Bug, design: PaintBrush, tests: TestTube,
  docs: FileText, research: MagnifyingGlass, config: Wrench, deploy: RocketLaunch,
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

// ── A · Same card, new meanings ─────────────────────────────────────────

function CardA({ card, role }) {
  const desc = role === 'done' ? card.outcome : role === 'todo' ? card.desc : null
  return (
    <Shell card={card} role={role}>
      <TopRow card={card} role={role} />
      {desc && <p className="line-clamp-2 text-footnote text-[var(--text-secondary)] break-words">{desc}</p>}
      <Footer card={card} role={role} />
      <Note card={card} role={role} />
      <NeedsYou card={card} />
    </Shell>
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

// ── C · Progress first ──────────────────────────────────────────────────

function CardC({ card, role }) {
  const n = stepsDone(card)
  const total = card.steps.length
  const step = role === 'doing' ? card.steps[card.current]?.text : null
  // Done drops the bar (a column of full bars shouts); its steps join the foot line.
  const line = role === 'todo'
    ? `${total} steps planned`
    : role === 'doing' ? `Step ${card.current + 1} of ${total} · ${step}` : null
  const time = role === 'todo'
    ? `est. ${card.est}`
    : role === 'done' ? `took ${card.took} · ${n}/${total} steps` : card.elapsed
  return (
    <Shell card={card} role={role}>
      <TopRow card={card} role={role} quietLabels />
      {role === 'done' && <p className="line-clamp-2 text-footnote text-[var(--text-secondary)] break-words">{card.outcome}</p>}
      {line && (
        <div className="flex flex-col gap-1.5">
          <span className="text-footnote text-[var(--text-secondary)] truncate">{line}</span>
          {role === 'doing' && (
            <Progress size="sm" value={n} max={total} aria-label={`${n} of ${total} steps done`} />
          )}
        </div>
      )}
      <div className="flex items-center justify-between gap-2 text-caption text-[var(--text-secondary)]">
        <span className="flex min-w-0 items-center gap-1 tabular-nums">
          <Timer size={16} className="shrink-0" />
          <span className="truncate">{time} · {card.agent}</span>
        </span>
        {card.failing && (
          <span className="flex shrink-0 items-center gap-1">
            <XCircle size={16} weight="fill" className="text-[var(--notice-error-text)]" />
            {card.failing} failing
          </span>
        )}
        {card.blocked && (
          <span className="flex shrink-0 items-center gap-1"><Prohibit size={16} />{card.blocked}</span>
        )}
      </div>
      <NeedsYou card={card} />
    </Shell>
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
    id: 'a',
    title: 'A · Same card, new meanings',
    caption: 'Icon = kind of work · labels = area · date chip = time (clock: estimate; timer: running or took) · flag chip = tests or blocked · avatar = agent · Done description = outcome.',
    Card: CardA,
  },
  {
    id: 'b',
    title: 'B · Work receipt',
    caption: 'A, plus a mono receipt at the foot: files touched, +added −removed, PR or commit. Done cards lead with the outcome in primary text.',
    Card: CardB,
  },
  {
    id: 'c',
    title: 'C · Progress first',
    caption: 'Steps are the hero: the current step (in place of the note) over a thin bar; one quiet line for time and agent; quiet /area labels; only failing or blocked earn a mark.',
    Card: CardC,
  },
]

export default function AgentCardsSandbox() {
  return (
    <div className="min-h-screen bg-[var(--surface-page)] p-8 text-[var(--text-primary)]">
      <h1 className="mb-8 text-heading">Agent cards: proposals</h1>
      <div className="flex flex-col gap-12">
        {SECTIONS.map(({ id, title, caption, Card }) => (
          <section key={id} id={`proposal-${id}`} className="w-fit p-4 -m-4">
            <h2 className="text-body font-medium">{title}</h2>
            <p className="mt-1 mb-4 max-w-[872px] text-footnote text-[var(--text-secondary)]">{caption}</p>
            <MiniBoard Card={Card} />
          </section>
        ))}
      </div>
    </div>
  )
}
