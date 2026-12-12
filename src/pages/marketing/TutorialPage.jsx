import { useParams } from 'react-router-dom'
import { Clock, Sparkle, Crown } from '@phosphor-icons/react'
import InlineNotice from '../../components/ui/InlineNotice'
import ArticleLayout from '../../components/marketing/ArticleLayout'
import ArticleMarkdown from '../../components/marketing/ArticleMarkdown'
import RelatedSection from '../../components/marketing/RelatedSection'
import ClosingCta from '../../components/marketing/ClosingCta'
import MarketingNotFound from '../../components/marketing/MarketingNotFound'
import { MK_TAG } from '../../components/marketing/articleStyles'
import TutorialCard from '../../components/tutorials/TutorialCard'
import { getTutorial, relatedTutorials } from '../../content/tutorials'

// /tutorials/<slug> — one component renders any tutorial. Spec:
// docs/superpowers/specs/marketing/tutorials.md §3 (article). Reads the
// slug via the route param (same convention as TemplatePage.jsx).
// `tutorial.minutes` (read time) is only set on entries with a real body —
// a read time on an empty page is a fabricated signal — so the minutes tag
// only renders when it's present.
//
// tutorial.body is markdown (src/content/articles/tutorials/<slug>.md via
// src/lib/content.js), rendered by ArticleMarkdown on the one article scale;
// header + body are ArticleLayout (DESIGN.md §9).
export default function TutorialPage({ slug: slugProp }) {
  const params = useParams()
  const slug = slugProp || params.slug
  const tutorial = getTutorial(slug)

  if (!tutorial) {
    return <MarketingNotFound title="Tutorial not found" back={{ label: 'Back to all tutorials', to: '/tutorials' }} />
  }

  const related = relatedTutorials(tutorial)
  const pro = tutorial.tier === 'pro'

  return (
    <>
      <ArticleLayout
        crumbs={[{ label: 'Tutorials', to: '/tutorials' }, { label: tutorial.title }]}
        title={tutorial.title}
        lead={tutorial.summary}
        meta={
          <>
            {tutorial.minutes != null && (
              <span className={MK_TAG}>
                <Clock size={16} aria-hidden="true" /> {tutorial.minutes} min
              </span>
            )}
            <span className={MK_TAG}>
              {pro ? <Crown size={16} aria-hidden="true" /> : <Sparkle size={16} aria-hidden="true" />}
              {pro ? 'Pro' : 'Free'}
            </span>
          </>
        }
      >
        {tutorial.body ? (
          <ArticleMarkdown>{tutorial.body}</ArticleMarkdown>
        ) : (
          <InlineNotice variant="info">
            This tutorial is being written. In the meantime, the summary above is accurate — {tutorial.summary}
          </InlineNotice>
        )}
      </ArticleLayout>

      <RelatedSection title="Next up" count={related.length}>
        {related.map((t, i) => (
          <TutorialCard key={t.slug} tutorial={t} index={i} />
        ))}
      </RelatedSection>

      <ClosingCta
        title="Try it on your own board."
        lead="Open Kolumn in another tab and follow along."
        primary={{ label: 'Open Kolumn', to: '/onboarding' }}
        secondary={{ label: 'All tutorials', to: '/tutorials' }}
      />
    </>
  )
}
