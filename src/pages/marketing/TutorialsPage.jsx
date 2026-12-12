import MarketingHero from '../../components/marketing/MarketingHero'
import MarketingSection from '../../components/marketing/MarketingSection'
import ClosingCta from '../../components/marketing/ClosingCta'
import TutorialCard from '../../components/tutorials/TutorialCard'
import { TUTORIAL_TOPICS, tutorialsByTopic } from '../../content/tutorials'

// /tutorials — the hub. Spec: docs/superpowers/specs/marketing/tutorials.md §3.
// Grouped by "what you're doing" (the AI, working together, getting around)
// rather than by product, since Kolumn has one product. One section; the
// topic groups inside it sit 64px apart. Static: no auth.
export default function TutorialsPage() {
  const topics = TUTORIAL_TOPICS.map((topic) => ({ topic, items: tutorialsByTopic(topic.id) })).filter(
    ({ items }) => items.length > 0,
  )
  return (
    <>
      <MarketingHero
        align="left"
        title="Tutorials"
        lead="Short guides to the parts of Kolumn worth learning on purpose. Most take under ten minutes. Each one ends with something on your board."
      />

      <MarketingSection className="flex flex-col gap-16">
        {topics.map(({ topic, items }) => (
          <div key={topic.id}>
            <h2 className="font-heading font-[425] text-page-title text-[var(--text-primary)] tracking-tight mb-8">{topic.label}</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((tutorial, i) => (
                <TutorialCard key={tutorial.slug} tutorial={tutorial} index={i} />
              ))}
            </div>
          </div>
        ))}
      </MarketingSection>

      <ClosingCta
        title="Follow along on a board of your own."
        lead="Open a board in another tab and keep this page beside it."
        primary={{ label: 'Start free', to: '/onboarding' }}
        secondary={{ label: 'Browse help articles', to: '/support' }}
      />
    </>
  )
}
