import { Link } from 'react-router-dom'
import { CaretRight, FileText, Sparkle, Kanban, ChatCircleDots, Cube, CreditCard, LockKey } from '@phosphor-icons/react'
import MarketingHero from '../../components/marketing/MarketingHero'
import ClosingCta from '../../components/marketing/ClosingCta'
import { SUPPORT_CATEGORIES, SUPPORT_CONTACT, popularArticles } from '../../content/support'

// /support — the help-centre hub. Spec: docs/superpowers/specs/marketing/support.md §3.
// Six category cards (collapsed from the source's 16 collections) + a popular-articles
// list + a plain contact row instead of a chat bubble. Static: no auth, no Supabase.
// Head meta comes from the route registry via MarketingLayout once wired.

const SECTION = 'page-container'
const H2 = 'font-heading font-[425] text-page-title text-[var(--text-primary)] tracking-tight'

const ICONS = { Sparkle, Kanban, ChatCircleDots, Cube, CreditCard, LockKey }

function CategoryIcon({ name, size = 20 }) {
  const Cmp = ICONS[name]
  if (!Cmp) return null
  return <Cmp size={size} className="text-[var(--text-secondary)]" aria-hidden="true" />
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
        <section className={`${SECTION} pb-16`}>
          <h2 className="sr-only">Popular articles</h2>
          <div className="max-w-[812px] border-t border-[var(--border-subtle)]">
            {popular.map(({ article }) => (
              <Link
                key={article.slug}
                to={`/support/${article.slug}`}
                className="flex items-center justify-between gap-4 py-3 border-b border-[var(--border-subtle)] text-body font-medium text-[var(--text-primary)] hover:bg-[var(--fill-ghost-hover)] transition-colors duration-(--dur-hover-long) -mx-2 px-2 rounded-lg"
              >
                {article.title}
                <FileText size={18} className="shrink-0 text-[var(--text-muted)]" />
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className={`${SECTION} pb-(--section-gap)`}>
        <h2 className={`${H2} mb-8`}>Browse by topic</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {SUPPORT_CATEGORIES.map((category) => (
            <Link
              key={category.slug}
              to={`/support/${category.articles[0].slug}`}
              className="flex flex-col rounded-3xl border border-[var(--border-default)] bg-[var(--surface-card)] hover:bg-[var(--surface-raised)] transition-colors duration-(--dur-hover-long) overflow-hidden"
            >
              <div className="h-14 flex items-center px-5 border-b border-[var(--border-subtle)]">
                <CategoryIcon name={category.icon} />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <h3 className="text-reading font-medium text-[var(--text-primary)] mb-1.5">{category.label}</h3>
                <p className="text-footnote leading-5 text-[var(--text-secondary)] mb-4">{category.summary}</p>
                <p className="mt-auto font-mono text-caption text-[var(--text-muted)]">
                  {category.articles.length} articles
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className={`${SECTION} pb-(--section-gap)`}>
        <h2 className="sr-only">Categories</h2>
        <div className="max-w-[812px] flex flex-col gap-10">
          {SUPPORT_CATEGORIES.map((category) => (
            <div key={category.slug}>
              <h3 className="font-heading font-[425] text-heading text-[var(--text-primary)] mb-3 flex items-center gap-2">
                <CategoryIcon name={category.icon} size={18} />
                {category.label}
              </h3>
              <ul className="flex flex-col gap-1">
                {category.articles.map((article) => (
                  <li key={article.slug}>
                    <Link
                      to={`/support/${article.slug}`}
                      className="flex items-center gap-1.5 py-1.5 text-body text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-(--dur-hover-long)"
                    >
                      <CaretRight size={12} className="shrink-0 text-[var(--text-muted)]" />
                      {article.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <ClosingCta
        title="Didn’t find it?"
        lead="Write to us and a person answers."
        primary={{ label: 'Email support', href: `mailto:${SUPPORT_CONTACT}` }}
        secondary={{ label: 'Check status', to: '/status' }}
      />
    </>
  )
}
