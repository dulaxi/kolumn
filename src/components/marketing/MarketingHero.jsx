import Eyebrow from './Eyebrow'
import MarketingCrumbs from './MarketingCrumbs'
import { MarketingActions } from './MarketingAction'
import { ARTICLE } from './articleStyles'
import { cn } from '../../utils/cn'

// The top of every marketing page but the landing (DESIGN.md §9, owner pick
// 2026-12-12, marketing pass). Two shapes by page kind:
//   align="center" — product pages (pricing, features, solutions, templates,
//                    compare, connectors and their detail pages)
//   align="left"   — resource and company pages, one column
// The label slot above the h1 is an eyebrow on index pages and the
// breadcrumb on detail pages (`crumbs` wins). h1 size by page type (`size`),
// one weight everywhere. `aside` sits to the right of a left hero from `lg`
// and under a centred one; `meta` is a mono caption row under the lead
// (wraps on a phone); `note` is a mono caption line under the actions.
// `column="article"` puts the head on the article's 640 column, so an
// article header lines up with its body (`children`, which the caller
// places — ArticleLayout does).
const H1_SIZE = {
  display: 'text-mk-display',
  title: 'text-mk-title',
  article: 'text-mk-article',
  help: 'text-hero',
}

export default function MarketingHero({
  as: Tag = 'section',
  align = 'center',
  column,
  size = 'display',
  eyebrow,
  crumbs,
  title,
  lead,
  meta,
  actions,
  note,
  aside,
  children,
  className,
}) {
  const centered = align === 'center'
  const head = (
    <div className={cn('min-w-0', centered && 'text-center', column === 'article' && ARTICLE.column)}>
      {crumbs ? (
        <MarketingCrumbs items={crumbs} className={cn('mb-4', centered && 'justify-center')} />
      ) : eyebrow ? (
        <Eyebrow className="mb-4">{eyebrow}</Eyebrow>
      ) : null}
      <h1
        className={cn(
          'font-heading font-[425] tracking-tight text-[var(--text-primary)] max-w-3xl',
          H1_SIZE[size] || H1_SIZE.display,
          centered && 'mx-auto',
        )}
      >
        {title}
      </h1>
      {lead && (
        <p className={cn('mt-5 text-mk-lead text-[var(--text-secondary)] max-w-2xl', centered && 'mx-auto')}>{lead}</p>
      )}
      {meta && (
        <div
          className={cn(
            'mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-caption text-[var(--text-secondary)]',
            centered && 'justify-center',
          )}
        >
          {meta}
        </div>
      )}
      <MarketingActions
        actions={actions}
        className={cn('mt-8 flex flex-col sm:flex-row flex-wrap gap-3', centered ? 'items-center justify-center' : 'items-start')}
      />
      {note && (
        <p className={cn('mt-6 font-mono text-caption text-[var(--text-secondary)] max-w-2xl', centered && 'mx-auto')}>{note}</p>
      )}
    </div>
  )

  return (
    <Tag className={cn('page-container pt-(--hero-top) pb-(--section-gap)', className)}>
      {aside && !centered ? (
        <div className="grid lg:grid-cols-[minmax(0,1fr)_auto] gap-12 items-start">
          {head}
          <div className="min-w-0">{aside}</div>
        </div>
      ) : (
        head
      )}
      {aside && centered && <div className="mt-14">{aside}</div>}
      {children}
    </Tag>
  )
}
