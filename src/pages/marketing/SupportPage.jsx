import { Link } from 'react-router-dom'
import { CaretRight, Sparkle, Kanban, ChatCircleDots, Cube, CreditCard, LockKey } from '@phosphor-icons/react'
import MarketingHero from '../../components/marketing/MarketingHero'
import MarketingSection, { SectionHeading } from '../../components/marketing/MarketingSection'
import ContentCard from '../../components/marketing/ContentCard'
import ClosingCta from '../../components/marketing/ClosingCta'
import { SUPPORT_CATEGORIES, SUPPORT_CONTACT, popularArticles } from '../../content/support'

// /support — the help-centre hub. Spec: docs/superpowers/specs/marketing/support.md §3.
// Popular articles, six topic cards (collapsed from the source's 16
// collections), then every article by topic, and the contact band instead
// of a chat bubble. Static: no auth, no Supabase.

const ICONS = { Sparkle, Kanban, ChatCircleDots, Cube, CreditCard, LockKey }

function CategoryIcon({ name, size = 20 }) {
  const Cmp = ICONS[name]
  if (!Cmp) return null
  return <Cmp size={size} className="text-[var(--text-secondary)]" aria-hidden="true" />
}

// One article link row: a 48px tap row on a hairline, the caret right.
// No negative margins and no fill — the title darkens on hover.
const ARTICLE_ROW =
  'flex items-center justify-between gap-4 min-h-12 py-2 border-b border-[var(--border-subtle)] text-reading text-[var(--text-secondary)] ' +
  'hover:text-[var(--text-primary)] transition-colors duration-(--dur-hover-long)'

function ArticleRows({ articles }) {
  return (
    <ul className="border-t border-[var(--border-subtle)]">
      {articles.map((article) => (
        <li key={article.slug}>
          <Link to={`/support/${article.slug}`} className={ARTICLE_ROW}>
            {article.title}
            <CaretRight size={16} className="shrink-0" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default function SupportPage() {
  const popular = popularArticles()

  return (
    <>
      <MarketingHero
        align="left"
        title="How can we help?"
        lead="Answers about boards, cards, the AI pill and chat, workspaces, billing, and your data."
      />

      {popular.length > 0 && (
        <MarketingSection>
          <SectionHeading align="left" title="Popular articles" className="mb-8" />
          <div className="max-w-[812px]">
            <ArticleRows articles={popular.map(({ article }) => article)} />
          </div>
        </MarketingSection>
      )}

      <MarketingSection>
        <SectionHeading align="left" title="Browse by topic" className="mb-8" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {SUPPORT_CATEGORIES.map((category) => (
            <ContentCard
              key={category.slug}
              href={`#${category.slug}`}
              icon={<CategoryIcon name={category.icon} />}
              title={category.label}
              body={category.summary}
              linkLabel={`${category.articles.length} articles`}
            />
          ))}
        </div>
      </MarketingSection>

      <MarketingSection>
        <SectionHeading align="left" title="All articles" className="mb-8" />
        <div className="max-w-[812px] flex flex-col gap-12">
          {SUPPORT_CATEGORIES.map((category) => (
            <div key={category.slug} id={category.slug} className="scroll-mt-(--mk-nav-h)">
              <h3 className="font-heading font-[425] text-heading text-[var(--text-primary)] mb-3 flex items-center gap-2">
                <CategoryIcon name={category.icon} />
                {category.label}
              </h3>
              <ArticleRows articles={category.articles} />
            </div>
          ))}
        </div>
      </MarketingSection>

      <ClosingCta
        title="Didn’t find it?"
        lead="Write to us and a person answers."
        primary={{ label: 'Email support', href: `mailto:${SUPPORT_CONTACT}` }}
        secondary={{ label: 'Check status', to: '/status' }}
      />
    </>
  )
}
