import { ArrowSquareOut } from '@phosphor-icons/react'
import Card from '../../components/ui/Card'
import DynamicIcon from '../../components/board/DynamicIcon'
import MarketingHero from '../../components/marketing/MarketingHero'
import MarketingSection, { SectionHeading } from '../../components/marketing/MarketingSection'
import Eyebrow from '../../components/marketing/Eyebrow'
import FaqSection from '../../components/marketing/FaqSection'
import RelatedSection from '../../components/marketing/RelatedSection'
import ClosingCta from '../../components/marketing/ClosingCta'
import ComparisonCard from '../../components/comparisons/ComparisonCard'
import { PRICING } from '../../content/pricing'
import { KOLUMN_HONEST_INTRO } from '../../content/comparisons/_shared'
import { COMPARISONS_LIST } from '../../content/comparisons'

// One component renders every /compare/<slug> page. Section order follows
// docs/superpowers/specs/marketing/_competitor-monday.md §3's recipe for an
// honest comparison page: hero → structural positioning (not feature
// checkboxes) → where Kolumn differs → pricing side by side → the
// "choose them instead if" credibility anchor → FAQ → dated sources → the
// other comparisons → closing band. No
// section claims or implies social proof, a benchmark, or a user count —
// see _KOLUMN-BRIEF.md and the brief this page was built against.

function checkedOnLine(checkedOn, name) {
  return `Competitor details for ${name} checked on ${checkedOn}. Features and prices change — verify anything time-sensitive on ${name}’s own site before you rely on it.`
}

function TierCard({ tier }) {
  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4 flex flex-col gap-1.5">
      <p className="font-heading font-[425] text-reading text-[var(--text-primary)]">{tier.name}</p>
      <p className="text-page-title font-heading font-[425] text-[var(--text-primary)]">
        {tier.price}
        {tier.period && <span className="text-caption font-sans font-normal text-[var(--text-secondary)] ml-1">{tier.period}</span>}
      </p>
      {tier.caption && <p className="text-caption text-[var(--text-secondary)]">{tier.caption}</p>}
      {tier.note && <p className="text-mk-copy text-[var(--text-secondary)] mt-1">{tier.note}</p>}
    </div>
  )
}

export default function ComparisonPage({ comparison }) {
  const { name, checkedOn, hero, positioning, competitorPricing, differentiators, chooseThemInstead, competitorClaims, faq, cta } =
    comparison

  const kolumnTiers = PRICING.tiers.map((t) => ({
    name: t.name,
    price: t.price,
    period: t.period === 'month' ? '/month' : t.period === 'forever' ? 'forever' : null,
    caption: t.caption,
  }))

  const related = COMPARISONS_LIST.map(({ COMPARISON }) => COMPARISON).filter((c) => c.slug !== comparison.slug)
  const hasSources = competitorClaims?.length > 0

  return (
    <>
      <MarketingHero
        crumbs={[{ label: 'Compare', to: '/compare' }, { label: `Kolumn vs ${name}` }]}
        size="title"
        title={hero.h1}
        lead={hero.subhead}
        actions={[hero.cta, { label: 'See Kolumn pricing', to: '/pricing' }]}
        note={checkedOnLine(checkedOn, name)}
      />

      <MarketingSection>
        <SectionHeading title="How they’re built" />
        <div className="grid md:grid-cols-2 gap-10 max-w-5xl mx-auto">
          <div>
            <h3 className="font-heading font-[425] text-heading text-[var(--text-primary)] mb-2">Kolumn</h3>
            <p className="text-mk-copy text-[var(--text-secondary)]">{positioning.kolumn}</p>
          </div>
          <div>
            <h3 className="font-heading font-[425] text-heading text-[var(--text-primary)] mb-2">{name}</h3>
            <p className="text-mk-copy text-[var(--text-secondary)]">{positioning.competitor}</p>
          </div>
        </div>
      </MarketingSection>

      {differentiators?.length > 0 && (
        <MarketingSection>
          <SectionHeading title="Where Kolumn differs" />
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10 max-w-5xl mx-auto">
            {differentiators.map((d) => (
              <div key={d.title} className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <DynamicIcon name={d.icon} className="w-5 h-5 text-[var(--text-secondary)]" />
                  <h3 className="font-heading font-[425] text-heading text-[var(--text-primary)]">{d.title}</h3>
                </div>
                <p className="text-mk-copy text-[var(--text-secondary)]">{d.body}</p>
              </div>
            ))}
          </div>
        </MarketingSection>
      )}

      <MarketingSection>
        <SectionHeading
          title="Pricing, side by side"
          lead={`Kolumn’s prices come from /pricing. ${name}’s come from ${competitorPricing.source}, checked ${competitorPricing.checkedOn}.`}
          className="mb-10"
        />
        <div className="grid md:grid-cols-2 gap-10 max-w-5xl mx-auto">
          <div>
            <Eyebrow className="mb-3">Kolumn</Eyebrow>
            <div className="flex flex-col gap-3">
              {kolumnTiers.map((tier) => (
                <TierCard key={tier.name} tier={tier} />
              ))}
            </div>
          </div>
          <div>
            <Eyebrow className="mb-3">{name}</Eyebrow>
            <div className="flex flex-col gap-3">
              {competitorPricing.tiers.map((tier) => (
                <TierCard key={tier.name} tier={tier} />
              ))}
            </div>
          </div>
        </div>
      </MarketingSection>

      {chooseThemInstead?.length > 0 && (
        <MarketingSection>
          <SectionHeading title={`Choose ${name} instead if`} lead={KOLUMN_HONEST_INTRO} />
          <div className="max-w-3xl mx-auto flex flex-col">
            {chooseThemInstead.map((item) => (
              <div key={item.title} className="grid grid-cols-1 sm:grid-cols-[1fr_2fr] gap-3 sm:gap-8 pt-6 pb-6 border-t border-[var(--border-subtle)]">
                <h3 className="font-heading font-[425] text-heading text-[var(--text-primary)]">{item.title}</h3>
                <p className="text-mk-copy text-[var(--text-secondary)]">{item.body}</p>
              </div>
            ))}
          </div>
        </MarketingSection>
      )}

      <FaqSection title="Questions" items={faq} band />

      {hasSources && (
        <MarketingSection padTop>
          <Card variant="raised" padding="lg" className="max-w-3xl mx-auto">
            <h2 className="font-heading font-[425] text-heading text-[var(--text-primary)] mb-1">Sources</h2>
            <p className="text-mk-copy text-[var(--text-secondary)] mb-4">
              Every claim about {name} above is checked against one of these pages. {name} ships changes continuously —
              if something here looks out of date, that&rsquo;s why.
            </p>
            <ul className="flex flex-col gap-2.5">
              {competitorClaims.map((claim) => (
                <li key={claim.text} className="text-mk-copy text-[var(--text-secondary)]">
                  <span className="text-[var(--text-primary)]">{claim.text}</span>{' '}
                  <a
                    href={claim.source}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--text-secondary)] underline underline-offset-2 hover:text-[var(--text-primary)] transition-colors duration-(--dur-hover-long)"
                  >
                    Source
                    <ArrowSquareOut size={16} />
                  </a>{' '}
                  <span className="font-mono text-caption text-[var(--text-secondary)]">checked {claim.checkedOn}</span>
                </li>
              ))}
            </ul>
          </Card>
        </MarketingSection>
      )}

      <RelatedSection title="More comparisons" count={related.length} padTop={!hasSources}>
        {related.map((c) => (
          <ComparisonCard key={c.slug} comparison={c} />
        ))}
      </RelatedSection>

      <ClosingCta
        title={cta.heading}
        lead={`Every board feature is on Free, with ${PRICING.limits.freeMessagesPerDay} AI messages a day.`}
        primary={hero.cta}
        secondary={{ label: 'Compare all three', to: '/compare' }}
      />
    </>
  )
}
