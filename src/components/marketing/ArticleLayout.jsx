import MarketingHero from './MarketingHero'
import { ARTICLE } from './articleStyles'

// One article header and body (DESIGN.md §9, owner pick 2026-12-12,
// marketing pass) for blog posts, tutorials, support articles, customer
// stories and legal documents: breadcrumb → h1 (size by type) → lead → mono
// meta row (date / read time / tag where they exist), all on the 640
// article column, and the body on the same column 48px below, so header and
// body share one left edge. `figure` (a story's board) runs the full
// container width between the two. The page's RelatedSection and ClosingCta
// follow.
export default function ArticleLayout({ crumbs, title, size = 'article', lead, meta, note, figure, children }) {
  return (
    <MarketingHero
      as="article"
      align="left"
      column="article"
      size={size}
      crumbs={crumbs}
      title={title}
      lead={lead}
      meta={meta}
      note={note}
    >
      {figure && <div className="mt-12">{figure}</div>}
      <div className={`${ARTICLE.column} mt-12`}>{children}</div>
    </MarketingHero>
  )
}
