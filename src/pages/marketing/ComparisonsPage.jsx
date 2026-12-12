import MarketingHero from '../../components/marketing/MarketingHero'
import MarketingSection, { SectionHeading } from '../../components/marketing/MarketingSection'
import ClosingCta from '../../components/marketing/ClosingCta'
import ComparisonCard from '../../components/comparisons/ComparisonCard'
import { COMPARISONS_LIST } from '../../content/comparisons'
import { CHECKED_ON } from '../../content/comparisons/_shared'
import { PRICING } from '../../content/pricing'

// /compare hub — lists the three honest comparison pages. Small on purpose:
// docs/superpowers/specs/marketing/_competitor-monday.md §3's recommendation
// is "three well-verified pages beat eight formulaic ones," so this hub
// never grows past the three Kolumn's brief names (Trello, Asana, Notion).

const START = { label: 'Start free', to: '/onboarding' }
const PRICING_LINK = { label: 'See pricing', to: '/pricing' }

export default function ComparisonsPage() {
  return (
    <>
      <MarketingHero
        eyebrow="Compare"
        title="How Kolumn compares"
        lead="Three honest, single-vendor comparisons — what each product actually is, what it costs, and where the other product is genuinely the better choice."
        actions={[START, PRICING_LINK]}
        note={`Competitor details last checked ${CHECKED_ON}.`}
      />

      <MarketingSection>
        <h2 className="sr-only">Comparisons</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {COMPARISONS_LIST.map(({ COMPARISON }) => (
            <ComparisonCard key={COMPARISON.slug} comparison={COMPARISON} />
          ))}
        </div>
      </MarketingSection>

      <MarketingSection>
        <SectionHeading
          title="Why only these three"
          lead="Asana, Trello, and Notion are the products Kolumn names on its own landing page as the field it sits in. Each comparison names real scenarios where the other product is the better choice — Kolumn is a young, narrower tool, and these pages say so plainly rather than pretending otherwise."
          className="mb-0"
        />
      </MarketingSection>

      <ClosingCta
        title="Still not sure? Start on Free and see for yourself."
        lead={`Every board feature is on Free, with ${PRICING.limits.freeMessagesPerDay} AI messages a day.`}
        primary={START}
        secondary={PRICING_LINK}
      />
    </>
  )
}
