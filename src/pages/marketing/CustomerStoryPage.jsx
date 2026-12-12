import { useParams } from 'react-router-dom'
import ScenarioTag from '../../components/customers/ScenarioTag'
import BoardPreview from '../../components/customers/BoardPreview'
import StoryCard from '../../components/customers/StoryCard'
import ArticleLayout from '../../components/marketing/ArticleLayout'
import RelatedSection from '../../components/marketing/RelatedSection'
import ClosingCta from '../../components/marketing/ClosingCta'
import MarketingNotFound from '../../components/marketing/MarketingNotFound'
import Prose from '../../components/marketing/Prose'
import { getStory, relatedStories } from '../../content/customers'

// /customers/<slug> — one component renders any story. Spec:
// docs/superpowers/specs/marketing/customers.md §3 (story template). Every
// scenario carries a visible "Scenario" tag in the header AND a
// plain-language disclosure sentence right under the headline — this page
// must never be mistaken for a real customer testimonial. `metrics` never
// renders here: scenarios show `setup` (what they configured) instead of a
// fabricated number. Header + body: ArticleLayout (DESIGN.md §9); the board
// and the setup facts are its full-width figure.
export default function CustomerStoryPage({ slug: slugProp }) {
  const params = useParams()
  const slug = slugProp || params.slug
  const story = getStory(slug)

  if (!story) {
    return <MarketingNotFound title="Story not found" back={{ label: 'Back to all scenarios', to: '/customers' }} />
  }

  const related = relatedStories(story)
  const isScenario = story.kind !== 'customer'
  const facts = [
    ['Team', story.teamSize],
    ['Work', story.role],
    ['Plan', story.plan],
    ['Boards', story.boards],
  ]

  return (
    <>
      <ArticleLayout
        size="title"
        crumbs={[{ label: 'Customers', to: '/customers' }, { label: story.name }]}
        title={story.headline}
        meta={<ScenarioTag kind={story.kind} persona={story.persona} />}
        note={
          isScenario
            ? 'This is an illustrative scenario — a composite of how people use Kolumn, not a named customer.'
            : undefined
        }
        figure={
          <>
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] overflow-hidden">
              <BoardPreview columns={story.boardPreview.columns} size="lg" />
            </div>
            <div className="grid md:grid-cols-3 gap-6 mt-8">
              <div className="border-l border-[var(--border-subtle)] pl-6 py-3">
                <dl className="font-mono text-caption flex flex-col gap-2">
                  {facts.map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-4">
                      <dt className="text-[var(--text-primary)]">{label}</dt>
                      <dd className="text-[var(--text-secondary)] text-right">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              {story.setup.map((item) => (
                <div key={item.label} className="border-l border-[var(--border-subtle)] pl-6 py-3">
                  <p className="font-mono text-caption text-[var(--text-secondary)] mb-1">{item.label}</p>
                  <p className="text-mk-copy text-[var(--text-primary)]">{item.text}</p>
                </div>
              ))}
            </div>
          </>
        }
      >
        <Prose blocks={story.body} />
      </ArticleLayout>

      <RelatedSection title="More scenarios" count={related.length}>
        {related.map((s) => (
          <StoryCard key={s.slug} story={s} />
        ))}
      </RelatedSection>

      <ClosingCta
        title="Try it on a board of your own"
        lead="Free tier, no card, a board in under a minute. Type the first three tasks into the pill and see what it does with them."
        primary={{ label: 'Start free', to: '/onboarding' }}
      />
    </>
  )
}
