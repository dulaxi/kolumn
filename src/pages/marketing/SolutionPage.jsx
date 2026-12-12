import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/ui/Button'
import SegmentedControl from '../../components/ui/SegmentedControl'
import { USER_BUBBLE, ASSISTANT_TEXT, ASSISTANT_FONT } from '../../constants/chatStyles'
import DynamicIcon from '../../components/board/DynamicIcon'
import CardVisual from '../../components/board/CardVisual'
import FaqItem from '../../components/marketing/FaqItem'
import { SHARED_FAQ, TIER_STRINGS } from '../../content/solutions/_shared'
import { resolveDueSentinel } from '../../lib/dueSentinel'

const noop = () => {}

// One component renders every /solutions/<slug> page (solution-page.md §3).
// Section order: hero → pains → how Kolumn helps → example board → FAQ →
// CTA band. The proof strip (§2) is intentionally absent — every vertical
// ships with an empty testimonials array (open question 1), so there is
// nothing to render yet; nothing here fakes a quote in the meantime.

const SECTION = 'page-container'
const H2 = 'font-heading font-[425] text-mk-section tracking-tight text-[var(--text-primary)]'

// A checklist on solution content is a count ({ done, total }), not the
// product's item array — synthesize placeholder items so CardVisual's real
// checklist pill (and expand-to-see-items affordance) renders correctly.
function checklistItemsFromCount(checklist) {
  if (!checklist) return []
  return Array.from({ length: checklist.total }, (_, i) => ({
    text: `Item ${i + 1}`,
    done: i < checklist.done,
  }))
}

// Renders the product's real card face (CardVisual) for a solution page's
// static example-board content. Content fields (due sentinel, checklist
// count, single assignee name) are adapted into the shape CardVisual/the
// real product expects; labels are already { text, color } pairs from the
// real vocabulary (src/utils/formatting.js LABEL_BG), so they pass through.
function BoardCard({ card }) {
  return (
    <CardVisual
      card={{
        id: card.title,
        title: card.title,
        description: card.description || '',
        icon: card.icon,
        priority: card.priority,
        due_date: resolveDueSentinel(card.due),
        checklist: checklistItemsFromCount(card.checklist),
        assignee_name: card.assignee || '',
        completed: false,
      }}
      labels={card.labels || []}
      profile={null}
      watchers={[]}
      font="default"
      labelStyle="alt"
      iconStyle="boxed"
      toggleLabelStyle={noop}
      toggleIconStyle={noop}
      onToggleChecklistItem={noop}
      onClick={noop}
      onComplete={noop}
      interactive={false}
    />
  )
}

// Hero right column — the vertical's example board cropped to its first two
// columns, ~2 cards each (solution-page.md §3.1: "not a doodle"). Cards hold
// the real board column width everywhere on the marketing site (260px,
// Column.jsx:152 at the sm breakpoint) rather than scaling to fit — see
// CLAUDE.md-adjacent spec note "one card width everywhere". Two 260px
// columns plus a gap fit this box's half of the hero at the sm breakpoint
// and up (no scroll); below that the box is full-width, so it stacks to one
// column instead of scrolling.
function HeroBoardPreview({ board }) {
  // One column, not two. The hero's right half measures ~516px at every
  // desktop width, and two 260px columns plus the panel padding need ~580 —
  // the second column was being clipped. A single column keeps the card at
  // its true in-app width (Column.jsx:152) with nothing cut off or scrolling.
  const cols = board.columns.slice(0, 1)
  return (
    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-raised)] p-4 sm:p-5 flex justify-center">
      <div className="flex flex-col sm:flex-row gap-5">
        {cols.map((col) => (
          <div
            key={col.title}
            className="flex flex-col gap-2 w-[290px] max-w-full shrink-0"
          >
            <div className="font-sans text-body font-semibold text-[var(--text-secondary)] truncate px-0.5">{col.title}</div>
            <div className="flex flex-col gap-2">
              {col.cards.slice(0, 3).map((card) => (
                <BoardCard key={card.title} card={card} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// The "how Kolumn helps" canvas — a static mock of the pill or chat doing
// the vertical's job, per the active tab. kind: 'pill' | 'chat' | 'info'.
function HelpCanvas({ help }) {
  const chat = help.kind === 'chat'
  return (
    <div className={`rounded-3xl border border-[var(--border-default)] bg-[var(--surface-raised)] p-6 sm:p-8 min-h-[240px] grid gap-6 items-center ${chat ? '' : 'md:grid-cols-2'}`}>
      <div className={chat ? 'min-w-0 w-full max-w-[560px] mx-auto' : 'min-w-0'}>
        {help.kind === 'pill' && (
          <div className="flex items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)] px-4 h-11 min-w-0">
            <DynamicIcon name={help.icon} className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            <span className="text-body text-[var(--text-primary)] truncate min-w-0">{help.prompt}</span>
          </div>
        )}
        {help.kind === 'chat' && (
          // The real chat thread (ChatMessage): your message right in the
          // mauve bubble, the reply as plain text beneath it.
          <div className="flex flex-col gap-4">
            <div className="flex justify-end">
              <div className={USER_BUBBLE}>{help.prompt}</div>
            </div>
            {help.result?.[0] && (
              <div className={`${ASSISTANT_TEXT} pl-1`} style={ASSISTANT_FONT}>{help.result[0]}</div>
            )}
          </div>
        )}
        {help.kind === 'info' && (
          <div className="flex items-center gap-3 text-[var(--text-secondary)]">
            <DynamicIcon name={help.icon} className="w-6 h-6 shrink-0" />
            <span className="text-body">No prompt needed — this is how the board behaves.</span>
          </div>
        )}
      </div>
      {!chat && <div className="min-w-0">
        {help.kind === 'pill' && help.result?.length > 0 && (
          <div className="flex flex-col gap-2 w-[290px] max-w-full">
            {help.result.map((card) => (
              <BoardCard key={card.title} card={card} />
            ))}
          </div>
        )}
      </div>}
    </div>
  )
}

export default function SolutionPage({ solution }) {
  const { slug, hero, pains, helpIntro, helps, board, faq, cta } = solution
  const [activeTab, setActiveTab] = useState(helps[0]?.tab)
  const activeHelp = helps.find((h) => h.tab === activeTab) || helps[0]
  const faqItems = [...SHARED_FAQ, ...faq]
  const onboardingHref = `/onboarding?board=${slug}`

  return (
    <>
      {/* Hero */}
      <section className={`${SECTION} pt-(--hero-top) pb-10 grid md:grid-cols-2 gap-10 items-center`}>
        <div>
          <p className="font-mono text-caption uppercase tracking-[0.08em] text-[var(--text-muted)] mb-4">{hero.eyebrow}</p>
          <h1 className="font-heading font-normal text-mk-title tracking-tight text-[var(--text-primary)] max-w-[42rem] mb-5">
            {hero.h1}
          </h1>
          <p className="text-heading leading-8 text-[var(--text-secondary)] max-w-[44rem] mb-8">{hero.subhead}</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button asChild variant="primary" size="cta">
              <Link to={onboardingHref}>Start free</Link>
            </Button>
            <Button asChild variant="secondary" size="cta">
              <a href="#board">See the example board</a>
            </Button>
          </div>
        </div>
        <HeroBoardPreview board={board} />
      </section>

      {/* Pain points */}
      <section className={`${SECTION} py-(--section-gap)`}>
        <h2 className={`${H2} text-center mb-10`}>Where it breaks today</h2>
        <div className="max-w-[40rem] mx-auto flex flex-col">
          {pains.map((pain) => (
            <div
              key={pain.title}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-8 pt-6 pb-6 border-t border-[var(--border-subtle)]"
            >
              <div className="flex items-start gap-2">
                <DynamicIcon name={pain.icon} className="w-5 h-5 text-[var(--text-muted)] mt-0.5 shrink-0" />
                <h3 className="font-heading font-[425] text-heading leading-snug text-[var(--text-primary)]">{pain.title}</h3>
              </div>
              <p className="text-mk-copy text-[var(--text-secondary)]">{pain.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How Kolumn helps */}
      {activeHelp && <section className={`${SECTION} pb-(--section-gap)`}>
        <div className="text-center mb-10">
          <h2 className={`${H2} mb-3`}>How Kolumn helps</h2>
          <p className="text-mk-copy text-[var(--text-secondary)] max-w-2xl mx-auto">{helpIntro}</p>
        </div>
        <div className="flex justify-center mb-8">
          <SegmentedControl
            ariaLabel="How Kolumn helps"
            value={activeTab}
            onChange={setActiveTab}
            options={helps.map((h) => ({
              value: h.tab,
              label: h.tab,
              icon: <DynamicIcon name={h.icon} className="w-4 h-4" />,
            }))}
          />
        </div>
        <HelpCanvas help={activeHelp} />
        <div className="grid md:grid-cols-2 gap-8 max-w-[54rem] mx-auto mt-8">
          <h3 className="font-heading font-[425] text-page-title text-[var(--text-primary)]">{activeHelp.title}</h3>
          <div>
            <p className="text-mk-copy text-[var(--text-secondary)]">{activeHelp.body}</p>
            {activeHelp.pro && (
              <p className="font-mono text-caption text-[var(--text-muted)] mt-2">{TIER_STRINGS.pillPro}</p>
            )}
            {activeHelp.kind === 'chat' && (
              <p className="font-mono text-caption text-[var(--text-muted)] mt-2">{TIER_STRINGS.chatReadTools}</p>
            )}
          </div>
        </div>
      </section>}

      {/* Example board — columns stay 290px, the app's desktop column width
          (Column.jsx:152), so a card is one size across the marketing site.
          The grid steps by the width the columns actually need inside
          page-container: one centred column under 690, two per row from 690
          (2 × 290 + 16), all four side by side from 1336 (4 × 290 + 3 × 16 =
          1208 of content). Never a horizontal scroll. */}
      <section id="board" className="page-container pb-(--section-gap)">
        <div className="text-center mb-10">
          <h2 className={`${H2} mb-2`}>{board.name}</h2>
          <p className="text-mk-copy text-[var(--text-secondary)]">An example board. Start with it, then make it yours.</p>
        </div>
        <div className="grid grid-cols-[minmax(0,290px)] justify-center gap-x-4 gap-y-8 min-[690px]:grid-cols-[repeat(2,290px)] min-[1336px]:grid-cols-[repeat(4,290px)]">
          {board.columns.map((col) => (
            <div key={col.title} className="min-w-0 flex flex-col gap-3">
              <div className="font-sans text-body font-semibold text-[var(--text-secondary)]">{col.title}</div>
              <div className="flex flex-col gap-2">
                {col.cards.map((card) => (
                  <BoardCard key={card.title} card={card} />
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-10">
          <Button asChild variant="primary" size="cta">
            <Link to={onboardingHref}>Start with this board</Link>
          </Button>
          <Button asChild variant="ghost" size="cta">
            <Link to="/templates">Browse all templates</Link>
          </Button>
        </div>
      </section>

      {/* FAQ */}
      <section className={`${SECTION} band py-(--section-gap)`}>
        <div className="text-center mb-12">
          <h2 className={H2}>Questions</h2>
        </div>
        <div className="flex flex-col max-w-[40rem] mx-auto">
          {faqItems.map((item, i) => (
            <FaqItem key={item.q} question={item.q} answer={item.a} index={i} />
          ))}
        </div>
      </section>

      {/* CTA band */}
      <section className={`${SECTION} py-(--section-gap)`}>
        <div className="rounded-3xl md:rounded-panel border border-[var(--border-default)] bg-[var(--surface-card)] p-8 md:p-16 flex flex-col md:flex-row md:items-center md:justify-between gap-6 text-center md:text-left">
          <h2 className="font-heading font-[425] text-page-title text-[var(--text-primary)]">{cta.heading}</h2>
          <div className="flex flex-col sm:flex-row gap-3 justify-center shrink-0">
            <Button asChild variant="secondary" size="cta">
              <Link to="/pricing">See pricing</Link>
            </Button>
            <Button asChild variant="primary" size="cta">
              <Link to={onboardingHref}>Start free</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  )
}
