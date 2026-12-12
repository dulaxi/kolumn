import { Link } from 'react-router-dom'
import Button from '../../components/ui/Button'
import MarketingHero from '../../components/marketing/MarketingHero'
import ClosingCta from '../../components/marketing/ClosingCta'
import MarketingSection, { SectionHeading } from '../../components/marketing/MarketingSection'
import {
  CONTENT_CARD,
  MEDIA_CARD,
  MEDIA_CARD_BODY,
  CONTENT_CARD_LINK,
  CARD_TITLE,
  CARD_COPY,
} from '../../components/marketing/ContentCard'
import ScenarioTag from '../../components/customers/ScenarioTag'
import BoardPreview from '../../components/customers/BoardPreview'
import StoryCard from '../../components/customers/StoryCard'
import { CUSTOMER_STORIES, featuredStory } from '../../content/customers'
import { CONTACT_EMAIL } from '../../content/pricing'

// /customers — the hub. Spec: docs/superpowers/specs/marketing/customers.md
// §3. Kolumn has no named customers, no logos, and no measured outcomes —
// this page launches as a scenario gallery instead, and every story is
// labelled "Scenario" wherever it appears (see ScenarioTag). The disclosure
// line under "Four scenarios" is load-bearing; do not remove it.

export default function CustomersPage() {
  const featured = featuredStory()
  const grid = CUSTOMER_STORIES.filter((s) => s.slug !== featured.slug)

  return (
    <>
      <MarketingHero
        align="left"
        title="How people run their work on Kolumn"
        lead="Kolumn is young and we don’t have customer logos to show you yet. What we have are four worked scenarios — the kinds of teams the product is built for, written out board by board. When real teams let us tell their story, they’ll appear here first."
        actions={[
          { label: 'Start free', to: '/onboarding' },
          { label: 'See pricing', to: '/pricing' },
        ]}
        aside={
          <div className="lg:w-80">
            <h2 className="sr-only">Featured scenario</h2>
            <Link to={`/customers/${featured.slug}`} className={`${MEDIA_CARD} ${CONTENT_CARD_LINK}`}>
              <div className="aspect-[16/9] bg-[var(--surface-raised)] border-b border-[var(--border-subtle)]">
                <BoardPreview columns={featured.boardPreview.columns} size="sm" />
              </div>
              <div className={MEDIA_CARD_BODY}>
                <ScenarioTag kind={featured.kind} persona={featured.persona} className="w-fit" />
                <h3 className={`${CARD_TITLE} line-clamp-2`}>
                  {featured.headline}
                </h3>
                <span className="inline-flex items-center justify-center h-7 px-2.5 rounded-lg bg-[var(--fill-secondary)] text-[var(--text-primary)] text-body font-[450] w-fit mt-1">
                  Read the scenario
                </span>
              </div>
            </Link>
          </div>
        }
      />

      <MarketingSection>
        <SectionHeading align="left" title="Four scenarios" className="mb-2" />
        <p className="font-mono text-caption text-[var(--text-secondary)] mb-8">
          Scenarios are illustrative — composite teams, real features, no invented numbers.
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {grid.map((story) => (
            <StoryCard key={story.slug} story={story} />
          ))}
        </div>
        <div className={`${CONTENT_CARD} mt-6 md:grid md:grid-cols-2 gap-6 items-center`}>
          <div>
            <h3 className={`${CARD_TITLE} mb-2`}>Using Kolumn for real work?</h3>
            <p className={CARD_COPY}>
              We&rsquo;d like to write it up — a short conversation, a look at the boards you&rsquo;re willing to
              show, and you approve every word before it goes live. First stories replace the scenarios above.
            </p>
          </div>
          <div className="md:justify-self-end">
            <Button asChild variant="secondary" size="cta">
              <a href={`mailto:${CONTACT_EMAIL}?subject=Our%20Kolumn%20story`}>Get in touch</a>
            </Button>
          </div>
        </div>
      </MarketingSection>

      <ClosingCta
        title="Try it on a board of your own"
        lead="Free tier, no card, a board in under a minute. Type the first three tasks into the pill and see what it does with them."
        primary={{ label: 'Start free', to: '/onboarding' }}
      />
    </>
  )
}
