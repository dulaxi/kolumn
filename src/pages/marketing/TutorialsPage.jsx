import MarketingHero from '../../components/marketing/MarketingHero'
import ClosingCta from '../../components/marketing/ClosingCta'
import TutorialCard from '../../components/tutorials/TutorialCard'
import { TUTORIAL_TOPICS, tutorialsByTopic } from '../../content/tutorials'

// /tutorials — the hub. Spec: docs/superpowers/specs/marketing/tutorials.md §3.
// Grouped by "what you're doing" (the AI, working together, getting around)
// rather than by product, since Kolumn has one product. Static: no auth.

const SECTION = 'page-container'

export default function TutorialsPage() {
  return (
    <>
      <MarketingHero
        align="left"
        title="Tutorials"
        lead="Short guides to the parts of Kolumn worth learning on purpose. Most take under ten minutes. Each one ends with something on your board."
      />

      {TUTORIAL_TOPICS.map((topic) => {
        const items = tutorialsByTopic(topic.id)
        if (items.length === 0) return null
        return (
          <section key={topic.id} className={`${SECTION} pb-12`}>
            <h2 className="font-heading font-[425] text-page-title text-[var(--text-primary)] tracking-tight mb-6">{topic.label}</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((tutorial, i) => (
                <TutorialCard key={tutorial.slug} tutorial={tutorial} index={i} />
              ))}
            </div>
          </section>
        )
      })}

      <ClosingCta
        title="Follow along on a board of your own."
        lead="Open a board in another tab and keep this page beside it."
        primary={{ label: 'Start free', to: '/onboarding' }}
        secondary={{ label: 'Browse help articles', to: '/support' }}
      />
    </>
  )
}
