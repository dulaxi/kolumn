import {
  Bug, CheckCircle, CheckSquare, Clock, Code, FileText, Files, GitCommit, GitPullRequest,
  CaretRight, Circle, DotsThree, Plus as PlusIcon, ClockCounterClockwise, DotsThreeVertical, Eye, FileCode, Hand, MagnifyingGlass,
  MinusCircle, PaintBrush, Paperclip, PauseCircle, PencilSimple, Play, Prohibit, Robot, RocketLaunch,
  ShieldCheck, TestTube, Timer, Wrench, X, XCircle,
} from '@phosphor-icons/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import CardVisual from '../../components/board/CardVisual'
import DynamicIcon from '../../components/board/DynamicIcon'
import Tooltip from '../../components/ui/Tooltip'
import LetterWave from '../../components/ui/LetterWave'
import Skeleton from '../../components/ui/Skeleton'
import PixelKlay from '../../components/klay/PixelKlay'
import useReducedMotion from '../../hooks/useReducedMotion'
import { PROFILE_COLORS } from '../../constants/colors'
import Avatar from '../../components/ui/Avatar'
import Button from '../../components/ui/Button'
import { CARD_CHIP } from '../../constants/buttonStyles'
import { LABEL_BG } from '../../utils/formatting'
import AgentBoardBadge from '../../components/board/AgentBoardBadge'
import Badge from '../../components/ui/Badge'
import { INLINE_CODE } from '../../components/ui/CodeBlock'
import ListRow from '../../components/ui/ListRow'
import Card from '../../components/ui/Card'
import { Stack } from '../../components/ui/Stack'
import ChatRow from '../../components/chat/ChatRow'
import SectionTitle from '../../components/projects/SectionTitle'
import { PANEL_HEADER, PANEL_TITLE } from '../../components/board/boardPanelStyles'
import Progress from '../../components/ui/Progress'
import { DIALOG_PANEL } from '../../constants/dialogStyles'
import { ICON_BTN, TOOLBAR_BTN, TOOLBAR_BTN_FILL } from '../../constants/buttonStyles'
import { COLOR_DOT_CLASSES } from '../../constants/colors'
import { useBoardStore } from '../../store/boardStore'
import { useAgentStore } from '../../store/agentStore'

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
        id: 't1', kind: 'docs', title: 'Write the copy', agent: 'agent 3', touched: null,
        labels: [{ text: 'content', color: 'pink' }, { text: 'src/landing', color: 'gray' }],
        desc: 'Headline, three benefit lines and the FAQ.', est: '~10 min',
        steps: [{ text: 'Headline' }, { text: 'Benefits' }, { text: 'FAQ' }],
      },
      {
        id: 't2', kind: 'deploy', title: 'Ship to staging', agent: 'Claude Code', touched: null,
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
        id: 'd1', kind: 'design', title: 'Sketch the new hero', agent: 'agent 2', current_focus: true, touched: 0,
        labels: [{ text: 'frontend', color: 'blue' }],
        note: 'Editing Hero.jsx', elapsed: '12 min', files: 2, add: 86, del: 12,
        steps: [{ text: 'Desktop layout', done: true }, { text: 'Mobile screenshots' }, { text: 'Dark theme' }, { text: 'Hand-off notes' }],
        current: 1,
      },
      {
        id: 'd2', kind: 'code', title: 'Build the pricing table', agent: 'Codex', touched: 3,
        labels: [{ text: 'frontend', color: 'blue' }, { text: 'src/pricing', color: 'gray' }],
        note: 'Fixing the yearly toggle', elapsed: '25 min', failing: 2, files: 4, add: 210, del: 48,
        steps: [{ text: 'Table markup', done: true }, { text: 'Plan data', done: true }, { text: 'Yearly toggle' }],
        current: 2,
      },
      {
        id: 'd3', kind: 'bug', title: 'Fix checkout bug', agent: 'Claude Code', touched: 6,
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
        id: 'x1', kind: 'research', title: 'Audit the current page', agent: 'agent 2', touched: 8,
        labels: [{ text: 'frontend', color: 'blue' }],
        outcome: 'Found 6 issues: slow hero image, no mobile nav, unclear pricing.',
        took: '8 min', steps: [{ text: 'Lighthouse', done: true }, { text: 'Read copy', done: true }, { text: 'Write up', done: true }],
      },
      {
        id: 'x2', kind: 'tests', title: 'Add pricing tests', agent: 'Codex', touched: 25,
        labels: [{ text: 'src/pricing', color: 'gray' }],
        outcome: 'Added 12 tests for plan switching; all pass.',
        took: '11 min', passing: [12, 12], files: 3, add: 120, del: 34, pr: 42,
        steps: [{ text: 'Monthly', done: true }, { text: 'Yearly', done: true }, { text: 'Edge cases', done: true }, { text: 'CI', done: true }],
      },
      {
        id: 'x3', kind: 'config', title: 'Tidy the Tailwind config', agent: 'Claude Code', touched: 60,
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

// W4: mm:ss counting up from the card's start, once a second. Reduced
// motion keeps the static "12 min".
function LiveClock({ from, still }) {
  const reduced = useReducedMotion()
  const [secs, setSecs] = useState(from)
  useEffect(() => {
    if (reduced) return undefined
    const t = setInterval(() => setSecs((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [reduced])
  if (reduced) return still
  const mm = String(Math.floor(secs / 60)).padStart(2, '0')
  const ss = String(secs % 60).padStart(2, '0')
  return <span className="font-mono tabular-nums">{mm}:{ss}</span>
}

function B2Chips({ card, role, live }) {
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
      {card.noTests && (
        <span className={CARD_CHIP}>
          <MinusCircle size={16} weight="regular" className="shrink-0" />
          No tests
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
        {role === 'todo' ? card.est : role === 'done' ? card.took
          : live ? <LiveClock from={12 * 60 + 4} still={card.elapsed} /> : card.elapsed}
      </span>
    </>
  )
}

// Sandbox-only: .btn-wave's letter wave with the rest raised from 45% to 75%,
// so the line reads near ink / cream at rest. Static under reduced motion,
// with the same two triggers as index.css's guard.
const AGENT_WAVE_CSS = `
@keyframes agent-letter-wave {
  0%, 14%, 100% { opacity: 0.75; }
  5%, 9% { opacity: 1; }
}
.btn-wave.agent-wave > span {
  opacity: 0.75;
  animation-name: agent-letter-wave;
}
@media (prefers-reduced-motion: reduce) {
  :root:not([data-motion="full"]) .agent-wave > span { animation: none !important; }
}
:root[data-motion="reduced"] .agent-wave > span { animation: none !important; }

/* D5 sonar: a ring grows out of the dot and fades (transform/opacity only).
   Reduced motion hides the ring; the solid dot stays. */
@keyframes agent-sonar {
  0% { transform: scale(1); opacity: 0.6; }
  100% { transform: scale(3); opacity: 0; }
}
.agent-sonar { animation: agent-sonar 1.6s var(--ease-out-quart) infinite; }
@media (prefers-reduced-motion: reduce) {
  :root:not([data-motion="full"]) .agent-sonar { animation: none !important; opacity: 0; }
}
:root[data-motion="reduced"] .agent-sonar { animation: none !important; opacity: 0; }
`

// The now-doing line, drawn by the sandbox once the card's working mark is
// gone (agentDoing off). Same markup as CardVisual's note. W1 runs it as the
// board loader's letter wave; W4 ends it with the typing caret.
function NowLine({ text, sign }) {
  const P = '-mt-1 text-footnote text-[var(--text-secondary)] break-words'
  if (sign === 'wave' || sign === 'pick' || sign === 'pick-dark') {
    // pick (owner): the opacity-only button wave in ink / cream, no colour.
    // pick-dark: the same wave resting at 75% (AGENT_WAVE_CSS), not 45%.
    const ink = sign !== 'wave'
    return (
      <p className={ink ? `${P} !text-[var(--text-primary)]` : P}>
        <span className="sr-only">{text}</span>
        <LetterWave
          text={text}
          tone={ink ? 'button' : 'typing'}
          className={sign === 'pick-dark' ? 'agent-wave' : ''}
        />
      </p>
    )
  }
  return (
    <p className={P}>
      {text}
      {sign === 'clock' && (
        <span aria-hidden="true" className="caret-blink ml-px inline-block h-[1em] w-px bg-current align-[-2px]" />
      )}
    </p>
  )
}

// One B2 card. `idea` swaps what sits in the assignee slot (round 3); with
// no idea it is "B2 · now": the real assignee avatar.
function B2Card({ card, role, idea, polish, noMark, sign, dot, ask, ring }) {
  const host = useRef(null)
  const [slots, setSlots] = useState(null)
  useLayoutEffect(() => {
    const root = host.current.firstElementChild
    const footer = root.querySelector('.justify-between.text-caption')
    // Idea 4 only: the name, not the chips, gives way when the row is tight
    // (the card's footer has no gap or shrink rule of its own for this).
    // Polish P1 (sandbox-only override of the label's `capitalize`): a path
    // label keeps its own case.
    if (polish?.includes('p1')) {
      root.querySelectorAll('button[aria-label^="Label "]').forEach((b) => {
        if (b.textContent.includes('/')) b.style.textTransform = 'none'
      })
    }
    // Polish P2: the outcome on a Done card reads in primary text.
    if (polish?.includes('p2') && role === 'done') {
      const desc = root.querySelector('p.line-clamp-2')
      if (desc) desc.style.color = 'var(--text-primary)'
    }
    if (idea === 'name' && footer) {
      footer.style.columnGap = '8px'
      footer.firstElementChild.style.flexShrink = '0'
      footer.lastElementChild.style.minWidth = '0'
    }
    const made = []
    const make = (parent, where = 'append') => {
      const el = document.createElement('span')
      el.style.display = 'contents'
      parent?.[where](el)
      made.push(el)
      return el
    }
    const chips = make(footer?.firstElementChild, 'prepend')
    const side = make(footer?.lastElementChild)
    // The avatar's own positioned wrapper (CardVisual's `relative flex` span).
    const badge = make(footer?.lastElementChild?.querySelector('span.relative'))
    // Working now: the sign sits on the card the agent is on right now.
    const live = sign && role === 'doing' && card.current_focus
    const iconBox = root.querySelector('button[aria-label^="Switch card icons"]')
    const iconWrap = iconBox?.firstElementChild
    const undo = []
    // W2: the AI shimmer behind the icon; the icon is lifted above it.
    const shimmer = live && sign === 'shimmer' ? make(iconBox, 'prepend') : null
    if (shimmer && iconWrap) { iconWrap.style.position = 'relative'; undo.push(() => { iconWrap.style.position = '' }) }
    // W3: the icon breathes (Tailwind's pulse, in the reduced-motion guard).
    if (live && sign === 'breathe' && iconWrap) { iconWrap.classList.add('animate-pulse'); undo.push(() => iconWrap.classList.remove('animate-pulse')) }
    const note = noMark ? make(root) : null
    const top = live && sign === 'klay' ? make(root) : null
    // States S1/S2: CardVisual's needs-you line (Hand) is hidden and the
    // sandbox's own line, same markup, takes its place.
    let askHost = null
    if (ask) {
      const handLine = [...root.querySelectorAll('p')].find((el) => el.className.includes('text-[var(--text-warning)]'))
      if (handLine) {
        handLine.style.display = 'none'
        undo.push(() => { handLine.style.display = '' })
        askHost = document.createElement('span')
        askHost.style.display = 'contents'
        handLine.after(askHost)
        made.push(askHost)
      }
    }
    // S4: the failed card's ring, the needs-you ring's classes in another colour.
    const ringCls = ring ? FAIL_RING[ring].split(' ') : []
    if (ringCls.length) { root.classList.add(...ringCls); undo.push(() => root.classList.remove(...ringCls)) }
    const receipt = document.createElement('div')
    receipt.style.display = 'contents'
    root.append(receipt)
    made.push(receipt)
    setSlots({ chips, side, badge, receipt, note, shimmer, top, ask: askHost })
    return () => { made.forEach((el) => el.remove()); undo.forEach((f) => f()) }
  }, [idea, polish, role, noMark, sign, card.current_focus, ask, ring])
  const live = sign && role === 'doing' && card.current_focus

  const who = idea ? helperName(card.agent) : card.agent
  const waitingOnYou = idea === 'whose-move' && card.needs
  // Ideas that draw their own mark (or none) leave the card's assignee empty.
  const ownSlot = idea === 'hidden' || idea === 'symbols' || idea === 'name'
  const assignees = ownSlot ? [] : [waitingOnYou ? ME.display_name : who]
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
          assignees,
          agent_note: card.note || null,
          agent_needs_you: card.needs || null,
        }}
        interactive={false}
        labels={card.labels}
        labelStyle="alt"
        toggleLabelStyle={noop}
        profile={idea === 'whose-move' ? ME : undefined}
        watchers={[]}
        onClick={noop}
        // Polish P3: only the card the agent touched last wears the working
        // mark and note; the rest of In progress is a plain card.
        agentDoing={!noMark && role === 'doing' && !(polish === 'p3' && !card.current_focus)}
      />
      {slots && createPortal(<B2Chips card={card} role={role} live={live && (sign === 'clock' || sign === 'pick' || sign === 'pick-dark')} />, slots.chips)}
      {slots?.note && role === 'doing' && card.note && !card.needs && createPortal(
        <>
          <NowLine text={card.note} sign={live ? sign : null} />
          {card.stopLine && <AgentLine {...card.stopLine} />}
        </>, slots.note)}
      {slots?.ask && ask && createPortal(<AgentLine tone="text-[var(--text-warning)]" {...ask} />, slots.ask)}
      {slots?.shimmer && createPortal(
        <Skeleton tone="ai" className="absolute inset-0" style={{ borderRadius: 'var(--radius-lg)' }} />, slots.shimmer)}
      {slots?.top && createPortal(
        <span className="pointer-events-none absolute -top-7 right-4">
          <PixelKlay animation="tap" px={1} label="Klay: the agent is on this card" />
        </span>, slots.top)}
      {slots && createPortal(<Receipt card={card} />, slots.receipt)}
      {slots && dot && createPortal(<StatusDot idea={dot} card={card} role={role} />, slots.side)}
      {slots && idea === 'symbols' && createPortal(<HelperSymbol name={who} />, slots.side)}
      {slots && idea === 'name' && createPortal(
        <span className="truncate text-caption text-[var(--text-secondary)]">{who}</span>, slots.side)}
      {slots && idea === 'life' && role === 'doing' && !card.needs && createPortal(<LifeDot />, slots.badge)}
    </div>
  )
}

// The owner's pick (idea 2): agent cards carry no assignee, so no circle.
// P1 and P2 picked; the blue working mark dropped (owner, after P3).
// ── Status dot: five ideas for the old assignee spot ────────────────────
// 8px dots, right end of the chip row. Pulses reuse the toast's pulse dot
// (opacity, in the reduced-motion guard); D5's sonar ring is AGENT_WAVE_CSS.
const DOT = 'size-2 shrink-0 rounded-full'
const ago = (m) => (m === 0 ? 'now' : m < 60 ? `${m}m` : `${Math.floor(m / 60)}h`)

function Pulse({ tone = 'text-[var(--border-mark)]', slow }) {
  return (
    <span
      className={`toast-pulse-dot ${tone}`}
      style={{ width: 8, height: 8, ...(slow ? { animationDuration: '2.4s' } : null) }}
    />
  )
}
const Solid = ({ bg = 'bg-[var(--border-mark)]', style }) => <span className={`${DOT} ${bg}`} style={style} />

function StatusDot({ idea, card, role }) {
  const now = role === 'doing' && card.current_focus
  const m = card.touched
  let dot = null
  let word = null
  if (idea === 'd1') {
    if (now) dot = <Pulse />
  } else if (idea === 'd2') {
    if (now) dot = <Pulse />
    else if (card.needs) dot = <Pulse tone="text-[var(--text-warning)]" slow />
    else if (role === 'todo') dot = <span className={`${DOT} border border-current text-[var(--text-secondary)]`} />
    else if (role === 'done') dot = <Solid bg="bg-[var(--accent-lime-text)]" />
    else if (m != null && m <= 5) dot = <Solid />
  } else if (idea === 'd3') {
    if (now) dot = <Pulse />
    else if (m != null && m < 60) {
      const o = m <= 3 ? 0.7 : m <= 6 ? 0.55 : m <= 8 ? 0.45 : 0.25
      dot = <Solid style={{ opacity: o }} />
    }
  } else if (idea === 'd4') {
    if (now) dot = <Pulse />
    else if (card.needs) dot = <Solid bg="bg-[var(--text-warning)]" />
    else if (m != null) dot = <Solid />
    if (dot) word = ago(m)
  } else if (idea === 'd5') {
    if (now) {
      dot = (
        <span className="relative flex size-2 shrink-0">
          <span aria-hidden="true" className="agent-sonar absolute inset-0 rounded-full bg-[var(--border-mark)]" />
          <Solid />
        </span>
      )
    } else if (m != null && m <= 5 && !card.needs) dot = <Solid />
  }
  if (!dot) return null
  const spoken = now ? 'Agent working on it now' : card.needs ? `Needs you, asked ${ago(m)} ago` : m != null ? `Touched ${ago(m)} ago` : 'Not started'
  return (
    <span className="flex items-center gap-1 text-caption tabular-nums text-[var(--text-secondary)]">
      <span className="sr-only">{spoken}</span>
      <span aria-hidden="true" className="flex items-center">{dot}</span>
      {word && <span aria-hidden="true">{word}</span>}
    </span>
  )
}

const DOT_IDEAS = [
  { id: 'd1', title: 'D1 · Live dot only', caption: 'A pulsing blue dot on the card being worked on now; no dot anywhere else.' },
  { id: 'd2', title: 'D2 · State dot on every card', caption: 'Working now pulses blue · touched in the last 5 min solid blue · needs you honey, slow pulse · not started a hollow ring · done lime.' },
  { id: 'd3', title: 'D3 · Fading freshness', caption: 'A blue dot that fades with time since the agent touched the card: now pulses, 3 min ~70%, 8 min ~45%, 25 min ~25%, 1 h gone.' },
  { id: 'd4', title: 'D4 · Dot + when', caption: 'The dot plus how long ago: now (pulsing), 3m, 8m, 25m, 1h; needs you is a honey dot with 6m; not started shows nothing.' },
  { id: 'd5', title: 'D5 · Sonar', caption: 'The card being worked on now sends out a fading ring every 1.6 s; touched in the last 5 min a solid dot; nothing else.' },
]
const dotCard = (dot) => function DotCard(props) { return <CardB2 {...props} dot={dot} /> }
const DOT_CARDS = Object.fromEntries(DOT_IDEAS.map(({ id }) => [id, dotCard(id)]))

// Working now (owner pick): the ink thinking wave resting at 75% + the live clock.
// CardVisual's NEEDS_YOU_CLASSES with the colour swapped (S4).
const FAIL_RING = {
  red: 'outline-2 outline-[var(--text-danger)] -outline-offset-2',
  copper: 'outline-2 outline-[var(--notice-error-text)] -outline-offset-2',
}
function CardB2(props) { return <B2Card {...props} idea="hidden" polish="p1 p2" noMark sign="pick-dark" /> }
// The B2 board with the picked states it can show at rest: S5's No tests chip.
function CardB2Final({ card, ...props }) {
  return <CardB2 card={card.id === 'x3' ? { ...card, noTests: true } : card} {...props} />
}

// ── Round 3: five ideas for the assignee slot ───────────────────────────

// A session is one tool with helpers: the lead and two helpers.
const HELPERS = { 'Claude Code': 'Claude Code', 'agent 2': 'Helper 2', 'agent 3': 'Helper 3', Codex: 'Helper 3' }
const helperName = (agent) => HELPERS[agent] || agent

// The viewer, drawn by the card's own "me" path (profile icon on the
// profile colour).
const ME = { id: 'me', display_name: 'You', icon: 'Smiley', color: PROFILE_COLORS[4].value }

// Idea 3: a stable glyph + soft wash per helper, in the "me" avatar's markup.
// The washes are AVATAR_COLORS entries.
const SYMBOLS = {
  'Claude Code': { glyph: 'Circle', bg: 'bg-[var(--color-mauve-wash)]' },
  'Helper 2': { glyph: 'Triangle', bg: 'bg-[var(--label-blue-bg)]' },
  'Helper 3': { glyph: 'Square', bg: 'bg-[var(--color-mint-wash)]' },
}

function HelperSymbol({ name }) {
  const s = SYMBOLS[name] || SYMBOLS['Claude Code']
  return (
    <Tooltip content={name}>
      <span className="relative flex">
        <span className="sr-only">{`Assigned to ${name}`}</span>
        <span
          aria-hidden="true"
          className={`w-5 h-5 rounded-full shrink-0 flex items-center justify-center ring-2 ring-[var(--surface-card)] text-[var(--text-secondary)] ${s.bg}`}
        >
          <DynamicIcon name={s.glyph} weight="fill" className="w-3 h-3" />
        </span>
      </span>
    </Tooltip>
  )
}

// Idea 5: the toast's pulse dot (toast-pulse-dot: 6px, opacity pulse, already
// in the reduced-motion guard) in the working mark's colour, ringed off the
// avatar by the card surface.
function LifeDot() {
  return (
    <span className="absolute -right-0.5 -top-0.5 flex rounded-full ring-2 ring-[var(--surface-card)]" aria-hidden="true">
      <span className="toast-pulse-dot text-[var(--border-mark)]" />
    </span>
  )
}

const ideaCard = (idea) => function IdeaCard(props) { return <B2Card {...props} idea={idea} /> }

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
]

// Working now: five signs for "the agent is on this card right now", on the
// In progress column of B2 (no working mark). Sketch the new hero is the
// card in hand; Build the pricing table is plain; Fix checkout bug needs you.
const WORKING_SIGNS = [
  { id: 'w1', sign: 'wave', title: 'W1 · Thinking wave', caption: 'The now-doing line runs the board loader’s letter wave (LetterWave, typing tone).' },
  { id: 'w2', sign: 'shimmer', title: 'W2 · AI shimmer', caption: 'The AI skeleton shimmer (Skeleton tone="ai") sweeps the kind-of-work icon box; the icon stays on top.' },
  { id: 'w3', sign: 'breathe', title: 'W3 · Live icon', caption: 'The kind-of-work icon gently breathes (opacity pulse); it stays recognisable.' },
  { id: 'w4', sign: 'clock', title: 'W4 · Live clock + caret', caption: 'The time chip ticks in mm:ss (JetBrains Mono) and the now-doing line ends in a blinking caret.' },
  { id: 'w5', sign: 'klay', title: 'W5 · Klay on the card', caption: 'Klay sits on the card’s top edge tapping his foot (the board loader’s tap, px 1).' },
]

function WorkingColumn({ sign }) {
  const col = COLUMNS.find((c) => c.role === 'doing')
  return (
    <div className="flex w-[280px] shrink-0 flex-col">
      <div className="flex items-baseline gap-2 px-0.5 pb-3">
        <h3 className="text-body font-semibold text-[var(--text-primary)]">{col.title}</h3>
        <span className="text-caption tabular-nums text-[var(--text-muted)]">{col.cards.length}</span>
      </div>
      <div className="flex flex-col gap-2">
        {col.cards.map((c) => <B2Card key={c.id} card={c} role="doing" idea="hidden" polish="p1 p2" noMark sign={sign} />)}
      </div>
    </div>
  )
}

// Polish: before | after pairs on B2, each showing only the cards it changes.
const cardsById = Object.fromEntries(COLUMNS.flatMap((col) => col.cards.map((c) => [c.id, { card: c, role: col.role }])))
const POLISH = [
  {
    id: 'p1',
    title: 'P1 · Lowercase folder labels',
    caption: 'Path labels (with a "/") keep their own case: src/pricing, src/landing. Word labels stay as the outline style draws them.',
    ids: ['t1', 'd2', 'x2'],
  },
  {
    id: 'p2',
    title: 'P2 · Darker outcome on Done cards',
    caption: 'The outcome on a Done card reads in primary text; To do and In progress descriptions stay secondary.',
    ids: ['x1', 'x2', 'x3'],
  },
  {
    id: 'p3',
    title: 'P3 · Blue only on the card the agent is on right now',
    caption: 'Only the card touched last keeps the blue working mark and its note; the other In progress card is plain, no note. The needs-you card is unchanged.',
    ids: ['d1', 'd2', 'd3'],
  },
]

function PolishPair({ ids, polish }) {
  return (
    <div className="flex items-start gap-4">
      {[['Before', undefined], ['After', polish]].map(([label, p]) => (
        <div key={label} className="flex w-[280px] shrink-0 flex-col">
          <h3 className="px-0.5 pb-3 text-body font-semibold text-[var(--text-primary)]">{label}</h3>
          <div className="flex flex-col gap-2">
            {ids.map((id) => {
              const { card, role } = cardsById[id]
              return <B2Card key={id} card={card} role={role} idea="hidden" polish={p} />
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

// Round 3: B2 (owner's base) and five ideas for its assignee slot.
const ROUND3 = [
  {
    id: 'b2',
    title: 'B2',
    caption: 'Picked: outline labels (paths keep their case) · time chip (~est / running / took) · tests chip (12/12 ✓ / 2 failing) · Blocked · steps · mono receipt · darker Done outcome · no assignee circle · no blue working border · working now: ink thinking wave resting at 75% + live mm:ss clock · states: needs review on a Done card (S2), an error ring on the failed card (S4), No tests on a Done card with no tests (S5, shown here on Tidy the Tailwind config).',
    Card: CardB2Final,
  },
  {
    id: '1-whose-move',
    title: '1 · Whose move',
    caption: 'The circle shows who the card waits on: the agent, or you (your own avatar, as the card draws "me") on the needs-you card.',
    Card: ideaCard('whose-move'),
  },
  {
    id: '2-hidden',
    title: '2 · Hidden on a one-agent board',
    caption: 'Every card is Claude Code’s, so no circle at all; the chip row gets the room.',
    Card: ideaCard('hidden'),
  },
  {
    id: '3-symbols',
    title: '3 · Helper symbols',
    caption: 'Claude Code (lead) ● · Helper 2 ▲ · Helper 3 ■: a stable glyph on a soft avatar wash, in place of initials.',
    Card: ideaCard('symbols'),
  },
  {
    id: '4-name',
    title: '4 · Small name',
    caption: 'The helper’s name in plain caption text at the end of the chip row, in place of the circle.',
    Card: ideaCard('name'),
  },
  {
    id: '5-sign-of-life',
    title: '5 · Sign of life',
    caption: 'The agent circle gets a small pulsing dot in the working-mark blue when touched in the last minute (the working cards); none otherwise. Static under reduced motion.',
    Card: ideaCard('life'),
  },
]

// ── States: five more agent states on the final B2 card ────────────────
// One agent line, the same markup as CardVisual's needs-you line: 16px icon,
// footnote text in the state's colour.
function AgentLine({ icon: Icon, tone, children }) {
  return (
    <p className={`-mt-1 flex items-start gap-1.5 text-footnote break-words ${tone}`}>
      <Icon size={16} className="mt-px shrink-0" aria-hidden="true" />
      <span className="min-w-0">{children}</span>
    </p>
  )
}
const cmd = (text) => <code className={INLINE_CODE}>{text}</code>

// The real header badge reads a board's session from the stores, so the
// sandbox seeds one board + one working session (dev-only page).
const BADGE_BOARD = 'sandbox-agent-board'
useBoardStore.setState((st) => ({ boards: { ...st.boards, [BADGE_BOARD]: { id: BADGE_BOARD, name: 'Sandbox', agent_session_id: 'sandbox-agent-session' } } }))
useAgentStore.setState((st) => ({
  sessions: {
    ...st.sessions,
    'sandbox-agent-session': { id: 'sandbox-agent-session', tool: 'claude-code', status: 'active', updated_at: new Date().toISOString(), needs_you_count: 0 },
  },
}))
// AgentBoardBadge has no word for Paused / Error: its markup, copied.
function BadgeCopy({ children }) {
  return (
    <Badge tone="neutral" className="gap-1 shrink-0">
      <Robot size={16} aria-hidden="true" />
      {children}
    </Badge>
  )
}

const by = (id) => cardsById[id].card
const failed = { card: by('d1'), role: 'doing', sign: null }
const STATES = [
  {
    id: 's2',
    title: 'S2 · Needs review (picked)',
    caption: 'Finished, wants you to check: Write the copy in Done with the honey ring and an Eye line. The card keeps its Done look (title struck through and muted, lime check).',
    sides: [
      { label: 'Before', cards: [{ card: by('t1'), role: 'todo' }] },
      { label: 'After', cards: [{
        card: { ...by('t1'), outcome: 'Headline, benefits and FAQ drafted.', took: '9 min', steps: by('t1').steps.map((x) => ({ ...x, done: true })), needs: 'Check the tone before I ship it?' },
        role: 'done',
        ask: { icon: Eye, children: 'Check the tone before I ship it?' },
      }] },
    ],
  },
  {
    id: 's4',
    title: 'S4 · Error (picked: red ring)',
    caption: 'Session-wide: the badge says Error. The failed card gets a 2px red inset ring like needs-you (--text-danger), no failure line; Editing Hero.jsx stays plain and the clock holds.',
    sides: [
      { label: 'Before', badge: 'live', cards: [{ card: by('d1'), role: 'doing', sign: 'pick-dark' }] },
      { label: 'After · red', badge: 'Claude Code · Error', cards: [{ ...failed, ring: 'red' }] },
    ],
  },
  {
    id: 's5',
    title: 'S5 · Done, not checked (picked)',
    caption: 'A Done card where no tests ran gets a neutral No tests chip (MinusCircle, the tests chip’s markup) instead of nothing; the checked card beside it keeps its lime 12/12.',
    sides: [
      { label: 'Before', cards: [{ card: by('x2'), role: 'done' }, { card: by('x3'), role: 'done' }] },
      { label: 'After', cards: [{ card: by('x2'), role: 'done' }, { card: { ...by('x3'), noTests: true }, role: 'done' }] },
    ],
  },
]
const STATES_NOT_PICKED = [
  {
    id: 's4-copper',
    title: 'S4 · Error, copper ring (not picked: red ring)',
    caption: 'The same failed card with the ring in --notice-error-text, DESIGN.md’s failure colour.',
    sides: [
      { label: 'Before', badge: 'live', cards: [{ card: by('d1'), role: 'doing', sign: 'pick-dark' }] },
      { label: 'After · copper', badge: 'Claude Code · Error', cards: [{ ...failed, ring: 'copper' }] },
    ],
  },
  {
    id: 's1',
    title: 'S1 · Needs your permission (not picked: keep the generic needs-you)',
    caption: 'The needs-you ring and honey line, with ShieldCheck and the command in mono. Watch-only, so no Allow button.',
    sides: [
      { label: 'Before', cards: [{ card: by('d3'), role: 'doing' }] },
      { label: 'After', cards: [{
        card: { ...by('d3'), needs: 'Allow npm install stripe?' },
        role: 'doing',
        ask: { icon: ShieldCheck, children: <>Allow {cmd('npm install stripe')}?</> },
      }] },
    ],
  },
  {
    id: 's3',
    title: 'S3 · Paused by a limit (not picked on the card: pause lives in the session view)',
    caption: 'The badge says Paused and until when; the card stops: no wave, the clock holds at 12 min, a secondary PauseCircle line says why.',
    sides: [
      { label: 'Before', badge: 'live', cards: [{ card: by('d1'), role: 'doing', sign: 'pick-dark' }] },
      { label: 'After', badge: 'Claude Code · Paused · until 3:40 pm', cards: [{
        card: { ...by('d1'), stopLine: { icon: PauseCircle, tone: 'text-[var(--text-secondary)]', children: 'Paused by a usage limit · resumes 3:40 pm' } },
        role: 'doing',
        sign: null,
      }] },
    ],
  },
]

function StatePair({ state }) {
  return (
    <div className="flex items-start gap-4">
      {state.sides.map(({ label, badge, cards }) => (
        <div key={label} className="flex w-[280px] shrink-0 flex-col">
          <h3 className="px-0.5 pb-3 text-body font-semibold text-[var(--text-primary)]">{label}</h3>
          {badge && (
            <div className="flex px-0.5 pb-3">
              {badge === 'live' ? <AgentBoardBadge boardId={BADGE_BOARD} /> : <BadgeCopy>{badge}</BadgeCopy>}
            </div>
          )}
          <div className="flex flex-col gap-2">
            {cards.map(({ card, role, sign = 'pick-dark', ask, ring }) => (
              <B2Card key={card.id} card={card} role={role} idea="hidden" polish="p1 p2" noMark sign={sign} ask={ask} ring={ring} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Card detail: three views of an agent card's dialog ──────────────────
// CardDetailPanel's shell, copied static (the real one reads the stores and
// portals through Modal): DIALOG_PANEL, the place line + attach · ⋮ · close,
// the 28px icon + page-title title, one row of 28px chips, labelled sections.
const CHIP = `${TOOLBAR_BTN} ${TOOLBAR_BTN_FILL}`
const SECTION_LABEL = 'flex items-center justify-between h-7 mb-1 text-body text-[var(--text-secondary)]'
const MONO_NUM = 'font-mono text-caption tabular-nums'
const PR = {
  title: 'Build the pricing table',
  desc: 'Monthly and yearly plans side by side, with a toggle that keeps the chosen plan.',
  labels: [{ text: 'Frontend', color: 'blue' }, { text: 'src/pricing', color: 'gray' }],
  steps: by('d2').steps,
  files: [
    { path: 'src/pricing/Table.jsx', add: 120, del: 20 },
    { path: 'src/pricing/Toggle.jsx', add: 60, del: 18 },
    { path: 'src/pricing/plans.ts', add: 22, del: 6 },
    { path: 'src/pricing/Table.test.jsx', add: 8, del: 4 },
  ],
  failing: ['yearly toggle', 'price format'],
  timeline: [
    { at: '12:31', icon: TestTube, text: 'Running tests — 2 failing (yearly toggle, price format)', tone: 'fail' },
    { at: '12:24', icon: PencilSimple, text: <>Edited <code className={INLINE_CODE}>Toggle.jsx</code></> },
    { at: '12:22', icon: X, text: 'You dismissed the question' },
    { at: '12:20', icon: Hand, text: 'Asked “Show prices with or without VAT?”', tone: 'ask' },
    { at: '12:15', icon: PencilSimple, text: <>Edited <code className={INLINE_CODE}>Table.jsx</code></> },
    { at: '12:06', icon: Play, text: 'Started · planned 3 steps' },
  ],
}
const Plus = ({ n }) => <span className="text-[var(--accent-lime-text)]">+{n}</span>
const Minus = ({ n }) => <span className="text-[var(--text-secondary)]">−{n}</span>

function DetailShell({ chips, children }) {
  return (
    <div className={`${DIALOG_PANEL} flex flex-col text-left md:p-6 p-4 w-[768px] max-w-3xl`}>
      <div className="shrink-0 flex items-center justify-between gap-3 h-7 mb-4">
        <span className="min-w-0 truncate text-body text-[var(--text-secondary)]">Pricing launch / In progress</span>
        <div className="shrink-0 flex items-center gap-1">
          <button type="button" className={ICON_BTN} aria-label="Attach files"><Paperclip /></button>
          <button type="button" className={ICON_BTN} aria-label="More options"><DotsThreeVertical /></button>
          <button type="button" className={ICON_BTN} aria-label="Close"><X /></button>
        </div>
      </div>
      <div className="shrink-0 flex items-start gap-2 -ml-1">
        <span className={ICON_BTN}><DynamicIcon name="Code" className="w-[22px] h-[22px] text-[var(--text-primary)]" /></span>
        <span className="font-heading font-[425] text-page-title text-[var(--text-primary)] break-words min-w-0 flex-1">{PR.title}</span>
      </div>
      <div className="shrink-0 flex flex-wrap items-center gap-1 mt-3">
        {PR.labels.map((l) => (
          <span key={l.text} className={`${CHIP} cursor-default`}>
            <span aria-hidden="true" className={`w-2 h-2 rounded-full shrink-0 ${COLOR_DOT_CLASSES[l.color]}`} />
            {l.text}
          </span>
        ))}
        {chips}
      </div>
      <div className="mt-5 -mx-2 px-2">{children}</div>
    </div>
  )
}

const FactChips = () => (
  <>
    <span className={`${CHIP} cursor-default`}><Timer size={16} className="shrink-0" />25 min</span>
    <span className={`${CHIP} cursor-default`}><XCircle size={16} weight="fill" className="shrink-0 text-[var(--color-copper)]" />2 failing</span>
    <span className={`${CHIP} cursor-default`}><Files size={16} className="shrink-0" />4 files</span>
  </>
)

// The checklist row's markup (CardChecklist), read-only: the agent ticks it.
function StepRows() {
  return PR.steps.map((st) => (
    <div key={st.text} className="flex items-center gap-2 min-h-8 py-1 pl-2 pr-1 rounded-lg">
      {st.done
        ? <CheckCircle weight="fill" className="shrink-0 text-[var(--accent-lime-text)]" />
        : <Circle className="shrink-0 text-[var(--text-secondary)]" />}
      <span className={`text-body flex-1 ${st.done ? 'line-through text-[var(--text-secondary)]' : 'text-[var(--text-primary)]'}`}>{st.text}</span>
      {!st.done && <span className="text-caption text-[var(--text-secondary)]">Fixing the yearly toggle</span>}
    </div>
  ))
}

const LINKS = [
  { icon: <GitPullRequest size={16} />, title: <span className="font-mono">#42</span>, description: 'Pull request · open' },
  { icon: <GitCommit size={16} />, title: <span className="font-mono">a1b2c3d</span>, description: 'Latest commit · 12:24' },
]

function DetailDV1() {
  return (
    <DetailShell chips={<FactChips />}>
      <div className="text-prose whitespace-pre-wrap break-words text-[var(--text-primary)]">{PR.desc}</div>
      <div className="mt-6">
        <div className={SECTION_LABEL}><span>Steps</span><span className="tabular-nums">2/3</span></div>
        <StepRows />
      </div>
      <div className="mt-6">
        <div className={SECTION_LABEL}><span>Changes</span><span className={MONO_NUM}><Plus n={210} /> <Minus n={48} /></span></div>
        {PR.files.map((f) => (
          <ListRow key={f.path} icon={<FileCode size={16} />} title={<span className="font-mono text-footnote">{f.path}</span>}
            trailing={<span className={MONO_NUM}><Plus n={f.add} /> <Minus n={f.del} /></span>} />
        ))}
      </div>
      <div className="mt-6">
        <div className={SECTION_LABEL}><span>Links</span></div>
        {LINKS.map((l) => <ListRow key={l.description} {...l} />)}
      </div>
    </DetailShell>
  )
}

function Timeline({ events = PR.timeline }) {
  return (
    <ol className="flex flex-col">
      {events.map((e, i) => {
        const Icon = e.icon
        const tone = e.tone === 'fail' ? 'text-[var(--color-copper)]' : e.tone === 'ask' ? 'text-[var(--text-warning)]' : e.tone === 'done' ? 'text-[var(--accent-lime-text)]' : 'text-[var(--text-secondary)]'
        const last = i === events.length - 1
        return (
          <li key={e.at} className="flex gap-3">
            <span className={`w-11 shrink-0 pt-[7px] ${MONO_NUM} text-[var(--text-secondary)]`}>{e.at}</span>
            <span className="relative flex w-4 shrink-0 justify-center pt-2">
              <Icon size={16} className={`relative ${tone}`} />
              {!last && <span aria-hidden="true" className="absolute top-7 -bottom-1 w-px bg-[var(--border-default)]" />}
            </span>
            <span className="min-w-0 flex-1 pt-1.5 pb-4 text-body text-[var(--text-primary)] break-words">{e.text}</span>
          </li>
        )
      })}
    </ol>
  )
}

const Fact = ({ icon, k, v }) => <ListRow icon={icon} title={<span className="text-[var(--text-secondary)]">{k}</span>} trailing={<span className="text-body text-[var(--text-primary)]">{v}</span>} />

function DetailDV2() {
  return (
    <DetailShell>
      <div className="grid grid-cols-[1fr_224px] gap-6">
        <div className="min-w-0">
          <div className={SECTION_LABEL}><span>What the agent did</span><span>newest first</span></div>
          <Timeline />
        </div>
        <div className="min-w-0 border-l border-[var(--border-subtle)] pl-4 -my-1">
          <div className={SECTION_LABEL}><span>Details</span></div>
          <Fact icon={<Timer size={16} />} k="Time" v="25 min" />
          <Fact icon={<XCircle size={16} weight="fill" className="text-[var(--color-copper)]" />} k="Tests" v="10/12" />
          <Fact icon={<CheckSquare size={16} />} k="Steps" v="2/3" />
          <Fact icon={<Files size={16} />} k="Files" v={<span className={MONO_NUM}>4 · <Plus n={210} /> <Minus n={48} /></span>} />
          <Fact icon={<Robot size={16} />} k="Agent" v="Codex" />
          <div className={`${SECTION_LABEL} mt-4`}><span>Links</span></div>
          {LINKS.map((l) => <ListRow key={l.description} icon={l.icon} title={l.title} />)}
        </div>
      </div>
    </DetailShell>
  )
}

const BAR_MAX = Math.max(...PR.files.map((f) => f.add + f.del))
function ChangeBar({ add, del }) {
  return (
    <span aria-hidden="true" className="flex h-1.5 w-16 shrink-0 gap-px">
      <span className="h-full rounded-full bg-[var(--accent-lime-text)]" style={{ width: `${(add / BAR_MAX) * 100}%` }} />
      <span className="h-full rounded-full bg-[var(--ink-soft)]" style={{ width: `${(del / BAR_MAX) * 100}%` }} />
    </span>
  )
}

function DetailDV3() {
  return (
    <DetailShell>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-[var(--border-default)] px-4 py-3 text-body">
        <span className="font-medium text-[var(--text-primary)]">Working</span>
        <span className="flex items-center gap-1.5 text-[var(--text-secondary)]"><Timer size={16} />25 min</span>
        <span className="flex items-center gap-1.5 text-[var(--text-primary)]">
          <XCircle size={16} weight="fill" className="text-[var(--color-copper)]" />
          10/12 tests
          <span className="text-[var(--text-secondary)]">· failing: {PR.failing.join(', ')}</span>
        </span>
        <span className="flex items-center gap-2 text-[var(--text-secondary)]">
          Steps
          <Progress value={2} max={3} size="sm" aria-label="Steps" className="w-16" />
          <span className="tabular-nums">2/3</span>
        </span>
      </div>
      <div className="mt-6">
        <div className={SECTION_LABEL}><span>4 files changed</span><span className={MONO_NUM}><Plus n={210} /> <Minus n={48} /></span></div>
        {PR.files.map((f) => (
          <ListRow key={f.path} icon={<FileCode size={16} />} title={<span className="font-mono text-footnote">{f.path}</span>}
            trailing={<><span className={`${MONO_NUM} w-16 text-right`}><Plus n={f.add} /> <Minus n={f.del} /></span><ChangeBar add={f.add} del={f.del} /></>} />
        ))}
      </div>
      <div className="mt-6">
        <ListRow onClick={noop} icon={<ClockCounterClockwise size={16} />} title="Activity" description="6 events · last at 12:31 · Running tests"
          trailing={<CaretRight size={16} />} />
      </div>
    </DetailShell>
  )
}

const DETAILS = [
  { id: 'dv1', title: 'DV1 · Same dialog, agent facts (not picked)', caption: 'Today’s card dialog with the agent’s data in its slots: labels and facts in the chip row, description, the agent’s steps (read-only ticks), the changes per file, and the links.', View: DetailDV1 },
  { id: 'dv2', title: 'DV2 · Timeline first (picked)', caption: 'The main column is what the agent did on this card, newest first, with times (the question it asked and when you dismissed it included); the facts sit in a right rail.', View: DetailDV2 },
  { id: 'dv3', title: 'DV3 · Receipt first (not picked)', caption: 'Like a pull request summary: a status strip (word, time, tests with the failing ones named, steps), the files with +/− bars, and a collapsed Activity row.', View: DetailDV3 },
]

// ── Session view: where session-wide states live ─────────────────────────
// One paused session: Landing page redesign, Claude Code, board Website,
// started 11:58, 34 min, paused by a usage limit until 3:40 pm; 4 cards.
const SESSION = { title: 'Landing page redesign', tool: 'Claude Code', board: 'Website', started: '11:58', time: '34 min', resumes: '3:40 pm', done: 2, total: 4 }
const SESSION_EVENTS = [
  { at: '12:32', icon: PauseCircle, text: 'Paused by a usage limit · resumes 3:40 pm' },
  { at: '12:31', icon: PencilSimple, text: <>Editing <code className={INLINE_CODE}>Hero.jsx</code> · Sketch the new hero</> },
  { at: '12:25', icon: Hand, text: 'Asked “Use Stripe or keep PayPal?” · Fix checkout bug', tone: 'ask' },
  { at: '12:19', icon: CheckCircle, text: 'Done · Add pricing tests', tone: 'done' },
  { at: '12:08', icon: CheckCircle, text: 'Done · Audit the current page', tone: 'done' },
  { at: '11:58', icon: Play, text: 'Started · 4 cards' },
]
const sessionCards = [
  { title: 'In progress', cards: [{ card: by('d1'), role: 'doing', sign: null }, { card: by('d3'), role: 'doing' }] },
  { title: 'Done', cards: [{ card: by('x1'), role: 'done' }, { card: by('x2'), role: 'done' }] },
]
const PAUSED_BADGE = `${SESSION.tool} · Paused`

// SV1: the header badge grows into a strip under the board title.
function SessionStrip() {
  return (
    <button
      type="button"
      className="flex items-center gap-3 h-8 -ml-2 px-2 rounded-lg text-footnote text-[var(--text-secondary)] hover:bg-[var(--fill-ghost-hover)] transition-colors duration-[var(--dur-hover)] ease-hover"
    >
      <BadgeCopy>{PAUSED_BADGE}</BadgeCopy>
      <span className="flex items-center gap-1"><PauseCircle size={16} />resumes {SESSION.resumes}</span>
      <span className="flex items-center gap-2">
        <Progress value={SESSION.done} max={SESSION.total} size="sm" aria-label="Cards done" className="w-12" />
        {SESSION.done} of {SESSION.total} done
      </span>
      <span className="flex items-center gap-1"><Timer size={16} />{SESSION.time}</span>
      <CaretRight size={16} />
    </button>
  )
}

function SessionBoardSV1() {
  return (
    <div className="w-[576px]">
      <h1 className="font-heading font-[425] text-page-title tracking-tight text-[var(--text-primary)]">{SESSION.board}</h1>
      <div className="mt-1 mb-4"><SessionStrip /></div>
      <div className="flex items-start gap-4">
        {sessionCards.map((col) => (
          <div key={col.title} className="flex w-[280px] shrink-0 flex-col">
            <div className="flex items-baseline gap-2 px-0.5 pb-3">
              <h3 className="text-body font-semibold text-[var(--text-primary)]">{col.title}</h3>
              <span className="text-caption tabular-nums text-[var(--text-muted)]">{col.cards.length}</span>
            </div>
            <div className="flex flex-col gap-2">
              {col.cards.map(({ card, role, sign = 'pick-dark' }) => (
                <B2Card key={card.id} card={card} role={role} idea="hidden" polish="p1 p2" noMark sign={sign} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// SV2: BoardPanel's shell (SHELL without the board-relative position), its
// 45px header and Stack body, SectionTitle headings.
const PANEL_SHELL = 'w-[340px] rounded-xl bg-[var(--surface-popover)] shadow-[var(--overlay-ring),var(--shadow-overlay)] flex flex-col overflow-hidden'
function SessionPanelSV2() {
  return (
    <aside aria-label="Agent session" className={PANEL_SHELL}>
      <div className={PANEL_HEADER}>
        <h2 className={`${PANEL_TITLE} pl-2`}>{SESSION.title}</h2>
        <Button variant="ghost" size="icon-sm" aria-label="Close"><X size={20} /></Button>
      </div>
      <Stack gap="lg" className="p-4">
        <section aria-label="Status" className="flex items-start gap-2">
          <PauseCircle size={16} className="mt-0.5 shrink-0 text-[var(--text-primary)]" />
          <div className="min-w-0">
            <p className="text-body font-medium text-[var(--text-primary)]">Paused · resumes {SESSION.resumes}</p>
            <p className="text-footnote text-[var(--text-secondary)]">Paused by a usage limit. It picks up where it left off.</p>
          </div>
        </section>
        <section aria-label="Session">
          <div className="-mx-2">
            <Fact icon={<Robot size={16} />} k="Tool" v={SESSION.tool} />
            <Fact icon={<Clock size={16} />} k="Started" v={SESSION.started} />
            <Fact icon={<Timer size={16} />} k="Time" v={SESSION.time} />
            <Fact icon={<CheckSquare size={16} />} k="Cards done" v={`${SESSION.done}/${SESSION.total}`} />
            <Fact icon={<Files size={16} />} k="Files" v={<span className={MONO_NUM}>6 · <Plus n={348} /> <Minus n={81} /></span>} />
          </div>
        </section>
        <section aria-label="Needs you">
          <SectionTitle>Needs you</SectionTitle>
          <div className="-mx-2">
            <ListRow onClick={noop} icon={<Hand size={16} className="text-[var(--text-warning)]" />} title="Fix checkout bug" description="Use Stripe or keep PayPal? · 12:25" trailing={<CaretRight size={16} />} />
          </div>
        </section>
        <section aria-label="Activity">
          <SectionTitle>Activity</SectionTitle>
          <Timeline events={SESSION_EVENTS} />
        </section>
        <section aria-label="Links">
          <SectionTitle>Links</SectionTitle>
          <div className="-mx-2">{LINKS.map((l) => <ListRow key={l.description} icon={l.icon} title={l.title} description={l.description} />)}</div>
        </section>
      </Stack>
    </aside>
  )
}

// SV3: the Agents page with this session's row opened up. The header is the
// page's own markup (inline here; the real one portals into the top bar).
const GROUP_LABEL = 'px-3 pb-1 text-footnote font-[450] text-[var(--text-secondary)]'
function AgentsPageSV3() {
  return (
    <div className="w-[672px]">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h1 className="font-heading font-[425] text-page-title tracking-tight text-[var(--text-primary)]">Agents</h1>
        <Button size="sm"><PlusIcon size={20} />Connect an agent</Button>
      </div>
      <div className="flex flex-col -mx-3">
        <h2 className={`${GROUP_LABEL} pt-2`}>Today</h2>
        <Card variant="outline" padding="sm" className="rounded-2xl mb-1">
          <div className="flex items-center min-w-0 gap-1">
            <span className="min-w-0 truncate text-body text-[var(--text-primary)]">{SESSION.title}</span>
            <span className="ml-auto"><Button variant="ghost" size="icon-sm" aria-label={`More options for ${SESSION.title}`}><DotsThree size={20} /></Button></span>
          </div>
          <p className="flex items-center gap-1 text-footnote text-[var(--text-secondary)]">
            {SESSION.tool} · <PauseCircle size={16} className="text-[var(--text-primary)]" /> Paused by a usage limit · resumes {SESSION.resumes} · {SESSION.board}
          </p>
          <div className="mt-3 flex items-center gap-3">
            <Progress value={SESSION.done} max={SESSION.total} size="sm" aria-label="Cards done" label={`${SESSION.done} of ${SESSION.total} cards done`} className="flex-1" />
          </div>
          <div className="mt-2 -mx-2">
            <ListRow onClick={noop} icon={<Hand size={16} className="text-[var(--text-warning)]" />} title="Fix checkout bug needs you" description="Use Stripe or keep PayPal? · 12:25" trailing={<CaretRight size={16} />} />
            <ListRow icon={<PencilSimple size={16} />} title={<>Last: editing <code className={INLINE_CODE}>Hero.jsx</code></>} description={`Sketch the new hero · 12:31 · ${SESSION.time} so far`} />
          </div>
        </Card>
        <ChatRow title="Pricing page" detail="Codex · Fixing the yearly toggle · Website" onOpen={noop} />
        <ChatRow title="Docs cleanup" detail="Claude Code · Done 2h ago · Docs" onOpen={noop} />
      </div>
    </div>
  )
}

const SESSION_VIEWS = [
  { id: 'sv1', title: 'SV1 · Board header strip', caption: 'The header badge grows into a slim strip under the board title: Paused, resumes 3:40 pm, 2 of 4 done, 34 min. Clicking it opens SV2 or SV3.', View: SessionBoardSV1 },
  { id: 'sv2', title: 'SV2 · Session panel', caption: 'A right panel opened from the badge (BoardPanel’s shell): status, facts, who needs you, the session’s timeline across all its cards (DV2’s markup), links.', View: SessionPanelSV2 },
  { id: 'sv3', title: 'SV3 · Agents page row', caption: 'The Agents page with this session’s row opened: the pause and when it resumes, cards done, the card that needs you, the last thing it did. Other sessions stay collapsed.', View: AgentsPageSV3 },
]

export default function AgentCardsSandbox() {
  return (
    <div className="min-h-screen bg-[var(--surface-page)] p-8 text-[var(--text-primary)]">
      <style>{AGENT_WAVE_CSS}</style>
      <h1 className="mb-8 text-heading">Agent cards</h1>
      <div className="flex flex-col gap-12">
        <h2 className="text-heading">Session view</h2>
        {SESSION_VIEWS.map(({ id, title, caption, View }) => (
          <section key={id} id={`session-${id}`} className="w-fit p-4 -m-4">
            <h2 className="text-body font-medium">{title}</h2>
            <p className="mt-1 mb-4 max-w-[576px] text-footnote text-[var(--text-secondary)]">{caption}</p>
            <View />
          </section>
        ))}
        <h2 className="mt-8 text-heading">States</h2>
        {STATES.map((st) => (
          <section key={st.id} id={`state-${st.id}`} className="w-fit p-4 -m-4">
            <h2 className="text-body font-medium">{st.title}</h2>
            <p className="mt-1 mb-4 max-w-[576px] text-footnote text-[var(--text-secondary)]">{st.caption}</p>
            <StatePair state={st} />
          </section>
        ))}
        <h2 className="mt-8 text-heading">Card detail</h2>
        {DETAILS.filter((d) => d.id === 'dv2').map(({ id, title, caption, View }) => (
          <section key={id} id={`detail-${id}`} className="w-fit p-4 -m-4">
            <h2 className="text-body font-medium">{title}</h2>
            <p className="mt-1 mb-4 max-w-[768px] text-footnote text-[var(--text-secondary)]">{caption}</p>
            <View />
          </section>
        ))}
        {ROUND3.slice(0, 1).map(({ id, title, caption, Card }) => (
          <section key={id} id={`proposal-${id}`} className="w-fit p-4 -m-4">
            <h2 className="text-body font-medium">{title}</h2>
            <p className="mt-1 mb-4 max-w-[872px] text-footnote text-[var(--text-secondary)]">{caption}</p>
            <MiniBoard Card={Card} />
          </section>
        ))}
        <h2 className="mt-8 text-heading">Working now</h2>
        <section id="working-pick" className="w-fit p-4 -m-4">
          <h2 className="text-body font-medium">Working now · pick</h2>
          <p className="mt-1 mb-4 max-w-[872px] text-footnote text-[var(--text-secondary)]">Before: W1 as built (typing-tone wave). After: the wave without colour (LetterWave button tone, in primary text) and the live mm:ss clock. After · darker: the same, letters resting at 75% instead of 45%.</p>
          <div className="flex items-start gap-4">
            {[['Before', 'wave'], ['After', 'pick'], ['After · darker', 'pick-dark']].map(([label, sign]) => (
              <div key={label} className="flex flex-col">
                <h3 className="px-0.5 pb-2 text-footnote font-medium text-[var(--text-secondary)]">{label}</h3>
                <WorkingColumn sign={sign} />
              </div>
            ))}
          </div>
        </section>
        {WORKING_SIGNS.map(({ id, sign, title, caption }) => (
          <section key={id} id={`working-${id}`} className="w-fit p-4 -m-4">
            <h2 className="text-body font-medium">{title}</h2>
            <p className="mt-1 mb-4 max-w-[576px] text-footnote text-[var(--text-secondary)]">{caption}</p>
            <WorkingColumn sign={sign} />
          </section>
        ))}
        <h2 className="mt-8 text-heading">Polish</h2>
        {POLISH.map(({ id, title, caption, ids }) => (
          <section key={id} id={`polish-${id}`} className="w-fit p-4 -m-4">
            <h2 className="text-body font-medium">{title}</h2>
            <p className="mt-1 mb-4 max-w-[576px] text-footnote text-[var(--text-secondary)]">{caption}</p>
            <PolishPair ids={ids} polish={id} />
          </section>
        ))}
        <h2 className="mt-8 text-heading">Earlier rounds</h2>
        {DETAILS.filter((d) => d.id !== 'dv2').map(({ id, title, caption, View }) => (
          <section key={id} id={`detail-${id}`} className="w-fit p-4 -m-4">
            <h2 className="text-body font-medium">{title}</h2>
            <p className="mt-1 mb-4 max-w-[768px] text-footnote text-[var(--text-secondary)]">{caption}</p>
            <View />
          </section>
        ))}
        {STATES_NOT_PICKED.map((st) => (
          <section key={st.id} id={`state-${st.id}`} className="w-fit p-4 -m-4">
            <h2 className="text-body font-medium">{st.title}</h2>
            <p className="mt-1 mb-4 max-w-[576px] text-footnote text-[var(--text-secondary)]">{st.caption}</p>
            <StatePair state={st} />
          </section>
        ))}
        <h2 className="text-body font-medium text-[var(--text-secondary)]">Status dot (not picked)</h2>
                {DOT_IDEAS.map(({ id, title, caption }) => (
          <section key={id} id={`dot-${id}`} className="w-fit p-4 -m-4">
            <h2 className="text-body font-medium">{title}</h2>
            <p className="mt-1 mb-4 max-w-[872px] text-footnote text-[var(--text-secondary)]">{caption}</p>
            <MiniBoard Card={DOT_CARDS[id]} />
          </section>
        ))}
        {[...SECTIONS, ...ROUND3.slice(1)].map(({ id, title, caption, Card }) => (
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
