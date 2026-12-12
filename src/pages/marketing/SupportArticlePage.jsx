import { useParams } from 'react-router-dom'
import InlineNotice from '../../components/ui/InlineNotice'
import ArticleLayout from '../../components/marketing/ArticleLayout'
import ArticleMarkdown from '../../components/marketing/ArticleMarkdown'
import ContentCard from '../../components/marketing/ContentCard'
import RelatedSection from '../../components/marketing/RelatedSection'
import ClosingCta from '../../components/marketing/ClosingCta'
import MarketingNotFound from '../../components/marketing/MarketingNotFound'
import { findArticle, SUPPORT_CONTACT } from '../../content/support'

// /support/<slug> — one component renders any article. Spec:
// docs/superpowers/specs/marketing/support.md §3. Reads the slug via the
// route param (same pattern as TemplatePage.jsx). Entries with body: null
// render a "coming soon" notice instead of an empty page.
// `article.updated` is only set on entries with a real body — a date on an
// empty page is a fabricated freshness signal — so the "Updated" meta only
// renders when it's present. Header + body: ArticleLayout on the one
// article scale; the h1 is `text-hero` for help articles (DESIGN.md §9).
export default function SupportArticlePage({ slug: slugProp }) {
  const params = useParams()
  const slug = slugProp || params.slug
  const found = findArticle(slug)

  if (!found) {
    return <MarketingNotFound title="Article not found" back={{ label: 'Back to support', to: '/support' }} />
  }

  const { article, category } = found
  const related = (article.related || [])
    .map((relSlug) => findArticle(relSlug))
    .filter(Boolean)

  return (
    <>
      <ArticleLayout
        size="help"
        crumbs={[{ label: 'Support', to: '/support' }, { label: article.title }]}
        title={article.title}
        meta={
          <>
            <span>{category.label}</span>
            {article.updated && <span>Updated {article.updated}</span>}
          </>
        }
      >
        {article.body ? (
          <ArticleMarkdown>{article.body}</ArticleMarkdown>
        ) : (
          <InlineNotice variant="info">
            This article is coming soon. In the meantime: {article.summary}
            {' — '}
            <a href={`mailto:${SUPPORT_CONTACT}`} className="underline underline-offset-[3px]">
              write to us
            </a>{' '}
            if you need the details now.
          </InlineNotice>
        )}
      </ArticleLayout>

      <RelatedSection title="Related articles" count={related.length}>
        {related.map(({ article: rel }) => (
          <ContentCard key={rel.slug} to={`/support/${rel.slug}`} title={rel.title} body={rel.summary} linkLabel="Read" />
        ))}
      </RelatedSection>

      <ClosingCta
        title="Still stuck?"
        lead="Write to us and a person answers."
        primary={{ label: 'Email support', href: `mailto:${SUPPORT_CONTACT}` }}
        secondary={{ label: 'All help articles', to: '/support' }}
      />
    </>
  )
}
