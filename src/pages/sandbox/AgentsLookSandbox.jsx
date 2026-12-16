import { Hand, X, Robot } from '@phosphor-icons/react'
import CardVisual from '../../components/board/CardVisual'
import ChatRow from '../../components/chat/ChatRow'
import Badge from '../../components/ui/Badge'
import Tooltip from '../../components/ui/Tooltip'

// Kept on purpose until the owner revisits the needs-you look (A chosen for
// now; B and C stay here). See DESIGN.md Agent sessions. Route: /sandbox/agents-look.

const base = { priority: 'medium', checklist: [], completed: false, assignees: [] }
const needs = { ...base, id: 'c1', title: 'Checkout bug', icon: 'Bug', description: '' }
const doing = { ...base, id: 'c2', title: 'Hero section', icon: 'Layout', description: '' }
const none = { ...base, id: 'c3', title: 'Pricing table', icon: 'Table', description: '' }

const Q = 'Use Stripe or keep PayPal?'
const noop = () => {}
const face = (card, extra = {}) => (
  <CardVisual card={card} interactive={false} labels={[]} watchers={[]} onClick={noop} {...extra} />
)

function Dismiss() {
  return (
    <span className="absolute right-2 top-2 z-10 flex">
      <Tooltip content="Dismiss">
        <button
          type="button"
          aria-label="Dismiss"
          className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--fill-ghost-hover)] cursor-pointer"
        >
          <X size={16} />
        </button>
      </Tooltip>
    </span>
  )
}

// The wrapper owns border, fill and ring; the card face inside is stripped.
const STRIP = '[&>div]:!border-0 [&>div]:!bg-transparent'
// Room on the right of the title row for the dismiss X (needs-you cards).
const STRIP_X = `${STRIP} [&>div]:!pr-10`

function OptionA() {
  return (
    <div className="relative rounded-2xl border border-[var(--color-mist)] bg-[var(--surface-card)] outline-2 -outline-offset-2 outline-[var(--text-warning)]">
      <div className={STRIP_X}>{face(needs)}</div>
      <p className="flex items-center gap-1.5 px-3.5 pb-3.5 -mt-1 text-footnote text-[var(--text-warning)]">
        <Hand size={16} className="shrink-0" /> {Q}
      </p>
      <Dismiss />
    </div>
  )
}

function OptionB() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[var(--color-mist)] bg-[var(--surface-card)]">
      <div className="flex items-center gap-1.5 bg-[var(--color-honey-wash)] py-2 pl-3.5 pr-10 text-footnote text-[var(--notice-warn-text)]">
        <Hand size={16} className="shrink-0" /> {Q}
      </div>
      <div className={STRIP}>{face(needs)}</div>
      <Dismiss />
    </div>
  )
}

function OptionC() {
  return (
    <div className="relative rounded-2xl border border-[var(--color-mist)] bg-[var(--surface-card)]">
      <div className={STRIP_X}>{face(needs)}</div>
      <div className="mx-3.5 mb-3.5 -mt-1 flex items-start gap-2 rounded-xl border border-[var(--border-default)] px-3 py-2 text-footnote text-[var(--text-secondary)]">
        <Hand size={16} className="mt-px shrink-0 text-[var(--text-warning)]" /> {Q}
      </div>
      <Dismiss />
    </div>
  )
}

function Doing() {
  return (
    <div className="rounded-2xl border border-[var(--color-mist)] bg-[var(--surface-card)]">
      <div className={STRIP}>{face(doing, { mark: 'working' })}</div>
      <p className="px-3.5 py-2 text-footnote text-[var(--text-secondary)]">Editing Hero.jsx</p>
    </div>
  )
}

const Col = ({ label, children }) => (
  <div className="flex flex-col gap-2">
    <span className="text-caption font-mono text-[var(--text-secondary)]">{label}</span>
    {children}
  </div>
)

export default function AgentsLookSandbox() {
  return (
    <div className="min-h-screen bg-[var(--surface-page)] p-8 text-[var(--text-primary)]">
      <h1 className="mb-6 text-heading">Agent sessions: looks</h1>

      <h2 className="mb-3 text-body font-medium">Needs-you card</h2>
      <div className="mb-10 grid max-w-[960px] grid-cols-3 gap-6">
        <Col label="A  honey ring + footnote"><OptionA /></Col>
        <Col label="B  honey band on top"><OptionB /></Col>
        <Col label="C  neutral card + notice block"><OptionC /></Col>
      </div>

      <h2 className="mb-3 text-body font-medium">Now doing, beside a needs-you card (A) and a plain card</h2>
      <div className="mb-10 grid max-w-[960px] grid-cols-3 gap-6">
        <Col label="working mark + footnote"><Doing /></Col>
        <Col label="needs you (A)"><OptionA /></Col>
        <Col label="plain"><div className="rounded-2xl">{face(none)}</div></Col>
      </div>

      <h2 className="mb-3 text-body font-medium">Agents page rows</h2>
      <div className="-mx-3 mb-10 max-w-[560px]">
        <ChatRow title="Fix the checkout flow" detail={`Codex · ${Q} · Website`} onOpen={noop} />
        <ChatRow title="Redesign the hero" detail="Claude Code · Editing Hero.jsx · Website" onOpen={noop} />
        <ChatRow title="Tidy the endpoints" detail="Claude Code · Quiet for 14 min · API cleanup" onOpen={noop} />
        <ChatRow title="Draft the launch plan" detail="ChatGPT · Done 2h ago · Q3 launch plan" onOpen={noop} />
      </div>

      <h2 className="mb-3 text-body font-medium">Board header badge</h2>
      <Badge tone="neutral" className="gap-1"><Robot size={16} /> Claude Code · Working · 2 need you</Badge>
    </div>
  )
}
