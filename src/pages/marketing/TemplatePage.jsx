import { useParams } from 'react-router-dom'
import { Columns, Cards, Tag } from '@phosphor-icons/react'
import NotFoundState from '../../components/ui/NotFoundState'
import MarketingHero from '../../components/marketing/MarketingHero'
import MarketingSection from '../../components/marketing/MarketingSection'
import FaqSection from '../../components/marketing/FaqSection'
import RelatedSection from '../../components/marketing/RelatedSection'
import ClosingCta from '../../components/marketing/ClosingCta'
import TemplateIcon from '../../components/templates/TemplateIcon'
import TemplateTile from '../../components/templates/TemplateTile'
import TemplatePreview from '../../components/templates/TemplatePreview'
import { getTemplate, relatedTemplates, templateCardCount, TEMPLATE_FAQ } from '../../content/templates'

// /templates/<slug> — one component renders any template's detail. Spec:
// docs/superpowers/specs/marketing/templates.md §D1-D7. Reads the slug via
// the route param, so this page is route-shape-agnostic — whoever wires
// /templates/:slug in MARKETING_ROUTES doesn't need a second component.

const H3 = 'font-heading font-[425] text-heading text-[var(--text-primary)] mb-3'

export default function TemplatePage({ slug: slugProp }) {
  const params = useParams()
  const slug = slugProp || params.slug
  const template = getTemplate(slug)

  if (!template) {
    return (
      <NotFoundState
        size="page"
        title="Template not found"
        body="That template doesn't exist, or the link is wrong."
        actions={[{ label: 'Back to all templates', to: '/templates' }]}
        className="pt-(--hero-top) pb-(--section-gap)"
      />
    )
  }

  const cardCount = templateCardCount(template)
  const related = relatedTemplates(template)

  return (
    <>
      <MarketingHero
        crumbs={[{ label: 'Templates', to: '/templates' }, { label: template.name }]}
        size="title"
        title={
          <>
            <TemplateIcon name={template.icon} size={32} className="inline-block align-[-6px] mr-2.5 text-[var(--text-secondary)]" />
            {template.name}
          </>
        }
        lead={template.description}
        meta={
          <>
            <span className="inline-flex items-center gap-1.5">
              <Tag size={16} />
              {template.use === 'team' ? 'Team' : 'Personal'} · {template.area}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Columns size={16} />
              {template.columns.length} columns
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Cards size={16} />
              {cardCount} starter cards
            </span>
          </>
        }
        actions={[
          { label: 'Use this template', to: '/onboarding' },
          { label: 'Back to all templates', to: '/templates', variant: 'ghost' },
        ]}
      />

      <MarketingSection>
        <h2 className="sr-only">Board preview</h2>
        <TemplatePreview template={template} />
      </MarketingSection>

      <MarketingSection>
        <div className="max-w-2xl mx-auto flex flex-col gap-10">
          <div>
            <h3 className={H3}>What&rsquo;s on the board</h3>
            <ul className="flex flex-col gap-2">
              {template.columns.map((col, i) => (
                <li key={col.title} className="text-mk-copy text-[var(--text-secondary)]">
                  <span className="text-[var(--text-primary)] font-medium">{col.title}</span>
                  {template.columnNotes?.[i] && <> — {template.columnNotes[i]}</>}
                </li>
              ))}
            </ul>
          </div>

          {template.audience && (
            <div>
              <h3 className={H3}>Who it&rsquo;s for</h3>
              <p className="text-mk-copy text-[var(--text-secondary)]">{template.audience}</p>
            </div>
          )}

          {template.prompts?.length > 0 && (
            <div>
              <h3 className={H3}>Try saying this in the pill</h3>
              <div className="flex flex-col gap-2 mb-3">
                {template.prompts.map((prompt) => (
                  <p
                    key={prompt}
                    className="font-mono text-footnote leading-[inherit] text-[var(--text-primary)] bg-[var(--surface-raised)] rounded-lg px-3.5 py-2.5 w-fit"
                  >
                    &ldquo;{prompt}&rdquo;
                  </p>
                ))}
              </div>
              <p className="text-caption text-[var(--text-secondary)]">{template.proNote}</p>
            </div>
          )}
        </div>
      </MarketingSection>

      <FaqSection items={TEMPLATE_FAQ} band />

      <RelatedSection title="More like this" count={related.length} padTop>
        {related.map((t) => (
          <TemplateTile key={t.slug} template={t} />
        ))}
      </RelatedSection>

      <ClosingCta
        title={`Start from ${template.name}`}
        lead="A normal board from the first second. Rename anything, delete anything."
        primary={{ label: 'Use this template', to: '/onboarding' }}
        secondary={{ label: 'Browse all templates', to: '/templates' }}
      />
    </>
  )
}
