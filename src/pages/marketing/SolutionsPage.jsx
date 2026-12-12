import DynamicIcon from '../../components/board/DynamicIcon'
import MarketingHero from '../../components/marketing/MarketingHero'
import MarketingSection, { SectionHeading } from '../../components/marketing/MarketingSection'
import ClosingCta from '../../components/marketing/ClosingCta'
import SolutionCard from '../../components/solutions/SolutionCard'
import { SOLUTIONS, GROUPS, PIECES } from '../../content/solutions'

// /solutions hub — solutions.md §3. Hero → card grid (grouped by team/work)
// → "what every board comes with" → closing band.

const START = { label: 'Start free', to: '/onboarding' }
const PRICING_LINK = { label: 'See pricing', to: '/pricing' }

function CardGroup({ group }) {
  return (
    <div className="mb-16 last:mb-0">
      <SectionHeading align="left" eyebrow={group.caption} title={group.title} className="mb-8" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {group.slugs.map((slug) => (
          <SolutionCard key={slug} solution={SOLUTIONS[slug]} />
        ))}
      </div>
    </div>
  )
}

export default function SolutionsPage() {
  return (
    <>
      <MarketingHero
        eyebrow="Solutions"
        title="One kanban. Eight ways to use it."
        lead="Kolumn doesn't change by industry — the board does. Pick the team that looks like yours and start from a board built for its work."
        actions={[START, PRICING_LINK]}
      />

      <MarketingSection>
        {GROUPS.map((group) => (
          <CardGroup key={group.id} group={group} />
        ))}
      </MarketingSection>

      <MarketingSection>
        <SectionHeading title="What every board comes with" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10 max-w-5xl mx-auto">
          {PIECES.map((piece) => (
            <div key={piece.title} className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <DynamicIcon name={piece.icon} className="w-5 h-5 text-[var(--text-secondary)]" />
                <h3 className="font-heading font-[425] text-heading text-[var(--text-primary)]">{piece.title}</h3>
              </div>
              <p className="text-mk-copy text-[var(--text-secondary)]">{piece.body}</p>
            </div>
          ))}
        </div>
      </MarketingSection>

      <ClosingCta
        title="Not on the list? Start with a blank board."
        lead="Every board has the same pieces. Name the columns, then type the first cards into the pill."
        primary={START}
        secondary={PRICING_LINK}
      />
    </>
  )
}
