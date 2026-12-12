import Button from '../../components/ui/Button'
import MarketingHero from '../../components/marketing/MarketingHero'
import MarketingSection, { SectionHeading } from '../../components/marketing/MarketingSection'
import FaqSection from '../../components/marketing/FaqSection'
import ClosingCta from '../../components/marketing/ClosingCta'
import { CONTENT_CARD, CARD_TITLE, CARD_COPY } from '../../components/marketing/ContentCard'
import { HERO, HOW_WE_BUILD, VALUES, ROLES, OPEN_ROLES_EMPTY, FAQ, CTA } from '../../content/careers'

// /careers — careers.md §3. Ships with zero open roles; the empty state is
// a designed component, not a placeholder. Static: no auth, no Supabase.

const SPLIT = 'grid md:grid-cols-[5fr_7fr] gap-10'

export default function CareersPage() {
  const visibleFaq = FAQ.filter((item) => item.a)

  return (
    <>
      <MarketingHero align="left" size="title" title={HERO.heading} lead={HERO.subhead} actions={[OPEN_ROLES_EMPTY.cta]} />

      <MarketingSection>
        <SectionHeading align="left" title={HOW_WE_BUILD.heading} />
        <div className="grid sm:grid-cols-3 gap-8">
          {HOW_WE_BUILD.items.map((item) => (
            <div key={item.title}>
              <h3 className={`${CARD_TITLE} mb-2`}>{item.title}</h3>
              <p className={CARD_COPY}>{item.body}</p>
            </div>
          ))}
        </div>
      </MarketingSection>

      <MarketingSection>
        <div className="rounded-3xl md:rounded-panel border border-[var(--border-default)] bg-[var(--surface-raised)] p-8 md:p-16">
          <SectionHeading align="left" title={VALUES.heading} />
          <div className="grid sm:grid-cols-2 gap-x-10 gap-y-8">
            {VALUES.items.map((item) => (
              <div key={item.index}>
                <p className="font-mono text-caption text-[var(--text-secondary)] mb-1">{item.index}</p>
                <h3 className={`${CARD_TITLE} mb-2`}>{item.title}</h3>
                <p className={CARD_COPY}>{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </MarketingSection>

      <MarketingSection id="roles">
        <div className={SPLIT}>
          <SectionHeading align="left" title={OPEN_ROLES_EMPTY.heading} lead={OPEN_ROLES_EMPTY.lede} className="mb-0" />
          {ROLES.length === 0 ? (
            <div className={CONTENT_CARD}>
              <p className="font-mono text-caption text-[var(--text-secondary)] mb-2">{OPEN_ROLES_EMPTY.caption}</p>
              <h3 className={`${CARD_TITLE} mb-2`}>{OPEN_ROLES_EMPTY.title}</h3>
              <p className={`${CARD_COPY} mb-4`}>{OPEN_ROLES_EMPTY.body}</p>
              <Button asChild variant="secondary" size="marketing" className="w-fit">
                <a href={OPEN_ROLES_EMPTY.cta.href}>{OPEN_ROLES_EMPTY.cta.label}</a>
              </Button>
            </div>
          ) : (
            <div className="rounded-3xl border border-[var(--border-default)] bg-[var(--surface-card)] divide-y divide-[var(--border-subtle)] overflow-hidden">
              {ROLES.map((role) => (
                <a
                  key={role.slug}
                  href={role.href}
                  className="flex items-center justify-between gap-4 py-4 px-5 min-h-[72px] hover:bg-[var(--surface-raised)] transition-colors duration-(--dur-hover-long)"
                >
                  <div>
                    <h3 className={CARD_TITLE}>{role.title}</h3>
                    <p className="font-mono text-caption text-[var(--text-secondary)]">
                      {role.team} · {role.location} · {role.type}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </MarketingSection>

      <FaqSection title="Questions" items={visibleFaq} />

      <ClosingCta title={CTA.heading} lead={CTA.body} primary={CTA.primary} secondary={CTA.secondary} />
    </>
  )
}
