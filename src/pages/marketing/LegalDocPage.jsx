import InlineNotice from '../../components/ui/InlineNotice'
import ArticleLayout from '../../components/marketing/ArticleLayout'
import Eyebrow from '../../components/marketing/Eyebrow'
import { ARTICLE } from '../../components/marketing/articleStyles'
import { CONTACT_EMAIL } from '../../content/pricing'

// Generic legal-document renderer — one component for every document in
// src/content/legal/*.js. Since the 2026-12-12 marketing pass it is an
// article like any other (DESIGN.md §9): ArticleLayout's header (breadcrumb
// "Legal / <title>", h1 `text-mk-article`, "Last updated" meta) and the one
// ARTICLE scale on the 640 column, plus a draft notice above the fold for
// documents that have not been reviewed by counsel yet. It ends with its
// questions line, not a closing band — a legal document isn't selling.
//
// `doc` shape: { title, lastUpdated, sections: [{ heading, body }], draft }
// where `body` is an array of paragraph strings and/or `{ list: [...] }`
// groups, and `draft` (default true) controls the "pending legal review"
// notice — set `draft: false` for a document that is already published and
// not a draft outline (terms.js, privacy.js).
//
// MarketingLayout supplies the surrounding nav/<main>/footer and head tags —
// this component renders only the document itself.

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

function SectionBody({ body }) {
  return body.map((item, i) => {
    if (typeof item === 'string') {
      return (
        <p key={i} className={ARTICLE.body}>
          {item}
        </p>
      )
    }
    if (item && Array.isArray(item.list)) {
      return (
        <ul key={i} className={`${ARTICLE.list} list-disc`}>
          {item.list.map((li, j) => (
            <li key={j}>{li}</li>
          ))}
        </ul>
      )
    }
    return null
  })
}

export default function LegalDocPage({ doc }) {
  const { title, lastUpdated, sections, draft = true } = doc
  const ids = sections.map((s) => slugify(s.heading))

  return (
    <ArticleLayout
      crumbs={[{ label: 'Legal' }, { label: title }]}
      title={title}
      meta={<span>Last updated {formatDate(lastUpdated)}</span>}
    >
      {draft && (
        <InlineNotice variant="warn" className="mb-10">
          Draft pending legal review. This document describes Kolumn&rsquo;s current practices in plain
          language. It has not yet been reviewed by counsel and is not a final legal agreement.
        </InlineNotice>
      )}

      <nav aria-label="Table of contents" className="mb-6">
        <Eyebrow className="mb-2">Contents</Eyebrow>
        <ul>
          {sections.map((s, i) => (
            <li key={ids[i]}>
              <a href={`#${ids[i]}`} className={`flex items-center min-h-10 text-reading ${ARTICLE.link}`}>
                {s.heading}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className={ARTICLE.flow}>
        {sections.map((s, i) => (
          <section key={ids[i]} aria-labelledby={ids[i]} className={ARTICLE.flow}>
            <h2 id={ids[i]} className={ARTICLE.h2}>
              {s.heading}
            </h2>
            <SectionBody body={s.body} />
          </section>
        ))}
      </div>

      <p className="mt-16 pt-6 border-t border-[var(--border-subtle)] font-mono text-caption text-[var(--text-secondary)]">
        Questions:{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className={ARTICLE.link}>
          {CONTACT_EMAIL}
        </a>
      </p>
    </ArticleLayout>
  )
}
