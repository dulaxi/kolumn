import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/ui/Button'
import SegmentedControl from '../../components/ui/SegmentedControl'
import { USER_BUBBLE, ASSISTANT_TEXT, ASSISTANT_FONT } from '../../constants/chatStyles'
import DynamicIcon from '../../components/board/DynamicIcon'
import CardVisual from '../../components/board/CardVisual'
import MarketingHero from '../../components/marketing/MarketingHero'
import MarketingSection, { SectionHeading } from '../../components/marketing/MarketingSection'
import FaqSection from '../../components/marketing/FaqSection'
import RelatedSection from '../../components/marketing/RelatedSection'
import ClosingCta from '../../components/marketing/ClosingCta'
import SolutionCard from '../../components/solutions/SolutionCard'
import { SHARED_FAQ, TIER_STRINGS } from '../../content/solutions/_shared'
import { SOLUTIONS, GROUPS } from '../../content/solutions'
import { resolveDueSentinel } from '../../lib/dueSentinel'

const noop = () => {}

// One component renders every /solutions/<slug> page (solution-page.md §3).
// Section order: hero → pains → how Kolumn helps → example board → FAQ →
// related solutions → closing band. The proof strip (§2) is intentionally absent — every vertical
// ships with an empty testimonials array (open question 1), so there is
// nothing to render yet; nothing here fakes a quote in the meantime.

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

// Under the centred hero: the vertical's example board cropped to its first
// columns, ~3 cards each (solution-page.md §3.1: "not a doodle"). Cards hold
// the app's real column width (290px, Column.jsx) rather than scaling to
// fit: two columns side by side from `sm` (2 × 290 + gap + padding fit the
// 672px box), one on a phone.
function HeroBoardPreview({ board }) {
  const cols = board.columns.slice(0, 2)
  if (cols.length === 0) return null
  return (
    <div className="max-w-2xl mx-auto rounded-3xl border border-[var(--border-default)] bg-[var(--surface-raised)] p-4 sm:p-6 flex justify-center">
      <div className="flex gap-5">
        {cols.map((col, i) => (
          <div
            key={col.title}
            className={`flex-col gap-2 w-[290px] max-w-full shrink-0 ${i === 0 ? 'flex' : 'hidden sm:flex'}`}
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

// The other solutions in this one's group (by team / by work).
function relatedSolutions(slug) {
  const group = GROUPS.find((g) => g.slugs.includes(slug))
  return (group?.slugs || []).filter((s) => s !== slug).map((s) => SOLUTIONS[s]).filter(Boolean)
}

export default function SolutionPage({ solution }) {
  const { slug, name, hero, pains, helpIntro, helps, board, faq, cta } = solution
  const [activeTab, setActiveTab] = useState(helps[0]?.tab)
  const activeHelp = helps.find((h) => h.tab === activeTab) || helps[0]
  const faqItems = [...SHARED_FAQ, ...faq]
  const onboardingHref = `/onboarding?board=${slug}`
  const related = relatedSolutions(slug)

  return (
    <>
      <MarketingHero
        crumbs={[{ label: 'Solutions', to: '/solutions' }, { label: name }]}
        size="title"
        title={hero.h1}
        lead={hero.subhead}
        actions={[
          { label: 'Start free', to: onboardingHref },
          { label: 'See the example board', to: '#board' },
        ]}
        aside={<HeroBoardPreview board={board} />}
      />

      {pains?.length > 0 && (
        <MarketingSection>
          <SectionHeading title="Where it breaks today" />
          <div className="max-w-[40rem] mx-auto flex flex-col">
            {pains.map((pain) => (
              <div
                key={pain.title}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-8 pt-6 pb-6 border-t border-[var(--border-subtle)]"
              >
                <div className="flex items-start gap-2">
                  <DynamicIcon name={pain.icon} className="w-5 h-5 text-[var(--text-secondary)] mt-1 shrink-0" />
                  <h3 className="font-heading font-[425] text-heading text-[var(--text-primary)]">{pain.title}</h3>
                </div>
                <p className="text-mk-copy text-[var(--text-secondary)]">{pain.body}</p>
              </div>
            ))}
          </div>
        </MarketingSection>
      )}

      {activeHelp && (
        <MarketingSection>
          <SectionHeading title="How Kolumn helps" lead={helpIntro} className="mb-10" />
          <div className="flex justify-center mb-8 max-w-full overflow-x-auto">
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
                <p className="font-mono text-caption text-[var(--text-secondary)] mt-2">{TIER_STRINGS.pillPro}</p>
              )}
              {activeHelp.kind === 'chat' && (
                <p className="font-mono text-caption text-[var(--text-secondary)] mt-2">{TIER_STRINGS.chatReadTools}</p>
              )}
            </div>
          </div>
        </MarketingSection>
      )}

      {/* Example board — columns stay 290px, the app's desktop column width
          (Column.jsx:152), so a card is one size across the marketing site.
          The grid steps by the width the columns actually need inside
          page-container: one centred column under 690, two per row from 690
          (2 × 290 + 16), all four side by side from 1336 (4 × 290 + 3 × 16 =
          1208 of content). Never a horizontal scroll. */}
      <MarketingSection id="board">
        <SectionHeading title={board.name} lead="An example board. Start with it, then make it yours." className="mb-10" />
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
      </MarketingSection>

      <FaqSection title="Questions" items={faqItems} band />

      <RelatedSection title="More solutions" count={related.length} padTop>
        {related.map((s) => (
          <SolutionCard key={s.slug} solution={s} />
        ))}
      </RelatedSection>

      <ClosingCta
        title={cta.heading}
        lead={`Start with the ${board.name} board, then make it yours.`}
        primary={{ label: 'Start free', to: onboardingHref }}
        secondary={{ label: 'See pricing', to: '/pricing' }}
      />
    </>
  )
}
