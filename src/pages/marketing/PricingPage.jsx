import PlanGrid from '../../components/marketing/PlanGrid'
import CompareTable from '../../components/marketing/CompareTable'
import MarketingHero from '../../components/marketing/MarketingHero'
import MarketingSection, { SectionHeading } from '../../components/marketing/MarketingSection'
import FaqSection from '../../components/marketing/FaqSection'
import ClosingCta from '../../components/marketing/ClosingCta'
import { PRICING } from '../../content/pricing'

// /pricing — pricing spec §3. Skeleton follows the source (name → cards →
// footnote → comparison → FAQ), then the closing band carries the
// reassurance ("Not sure? Start on Free."). Static: no auth, no Supabase.
// Head meta comes from the route registry via MarketingLayout.
export default function PricingPage() {
  const { hero, footnote, comparison, reassurance, faq } = PRICING
  return (
    <>
      <MarketingHero
        eyebrow="Pricing"
        size="title"
        title={hero.heading}
        lead={hero.subhead}
        aside={
          <>
            <h2 className="sr-only">Plans</h2>
            <PlanGrid />
            <p className="mt-8 text-center text-body text-[var(--text-secondary)] max-w-2xl mx-auto">{footnote}</p>
          </>
        }
      />

      <MarketingSection>
        <SectionHeading
          title="Compare plans"
          lead="Same boards on every plan. The plans differ in what the AI is allowed to do."
        />
        <CompareTable comparison={comparison} />
      </MarketingSection>

      <FaqSection items={faq} />

      <ClosingCta title={reassurance.heading} lead={reassurance.body} primary={reassurance.cta} />
    </>
  )
}
