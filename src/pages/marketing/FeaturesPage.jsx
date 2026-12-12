import { Link } from 'react-router-dom'
import { Sparkle, ChatCircle, Cube, Stack, ArrowsClockwise, MagnifyingGlass } from '@phosphor-icons/react'
import MarketingHero from '../../components/marketing/MarketingHero'
import MarketingSection, { SectionHeading } from '../../components/marketing/MarketingSection'
import ContentCard from '../../components/marketing/ContentCard'
import { PlanList } from '../../components/marketing/PlanRow'
import ClosingCta from '../../components/marketing/ClosingCta'
import { FEATURES, FEATURES_HUB } from '../../content/features'
import { PRICING } from '../../content/pricing'

// /features — the hub spec (docs/superpowers/specs/marketing/features.md
// §3): hero, the six-feature grid, a compact plan summary, and the closing
// band. Static content only — nothing here reads Supabase.

const ICONS = { Sparkle, ChatCircle, Cube, Stack, ArrowsClockwise, MagnifyingGlass }

// Every feature is real; not every one has a detail page yet. With no `to`,
// ContentCard renders an inert card — same shape, no link, no hover and no
// "Explore" affordance — instead of pointing at a page that doesn't exist.
function FeatureCard({ feature, headingAs }) {
  const Icon = ICONS[feature.icon]
  return (
    <ContentCard
      to={feature.to}
      icon={Icon && <Icon size={24} />}
      title={feature.name}
      body={feature.summary}
      linkLabel="Explore"
      headingAs={headingAs}
    />
  )
}

export default function FeaturesPage() {
  const { eyebrow, h1, subhead, heroCta, pricingLink, closing } = FEATURES_HUB
  const { freeMessagesPerDay, proMonthlyUsd } = PRICING.limits

  return (
    <>
      <MarketingHero eyebrow={eyebrow} title={h1} lead={subhead} actions={[heroCta, pricingLink]} />

      <MarketingSection>
        <SectionHeading title="Six pieces, one board" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((feature) => (
            <FeatureCard key={feature.slug} feature={feature} />
          ))}
        </div>
      </MarketingSection>

      <MarketingSection>
        <SectionHeading title="What each plan includes" />
        <PlanList
          plans={[
            { name: 'Free', body: `Every board feature. ${freeMessagesPerDay} AI messages a day.` },
            {
              name: 'Pro',
              body: `Every AI write action. $${proMonthlyUsd} a month.`,
              cta: { label: 'Start Pro trial', to: '/onboarding' },
            },
          ]}
        />
        <p className="mt-6 text-center">
          <Link
            to="/pricing"
            className="text-body text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-2 transition-colors duration-(--dur-hover-long)"
          >
            Compare plans in full →
          </Link>
        </p>
      </MarketingSection>

      <ClosingCta title={closing.h2} lead={closing.lead} primary={closing.cta} secondary={closing.secondary} />
    </>
  )
}
