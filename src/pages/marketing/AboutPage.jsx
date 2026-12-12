import MarketingHero from '../../components/marketing/MarketingHero'
import MarketingSection, { SectionHeading } from '../../components/marketing/MarketingSection'
import ClosingCta from '../../components/marketing/ClosingCta'
import { CARD_TITLE, CARD_COPY } from '../../components/marketing/ContentCard'
import Avatar from '../../components/ui/Avatar'
import { HERO, WHAT_IT_IS, TEAM, VALUES, DETAILS, CTA } from '../../content/about'

// /about — about.md §3. Left-aligned one-column hero (DESIGN.md §9, owner
// pick 2026-12-12); the sections below keep the two-column split (5/7) on
// the shared section rhythm. Static: no auth, no Supabase.

const SPLIT = 'grid md:grid-cols-[5fr_7fr] gap-10'

export default function AboutPage() {
  return (
    <>
      <MarketingHero align="left" size="title" title={HERO.heading} lead={HERO.subhead} actions={[HERO.cta]} />

      <MarketingSection>
        <div className={SPLIT}>
          <SectionHeading align="left" title={WHAT_IT_IS.heading} lead={WHAT_IT_IS.lede} className="mb-0" />
          <div className="grid sm:grid-cols-2 gap-x-8 gap-y-10">
            {WHAT_IT_IS.items.map((item) => (
              <div key={item.title}>
                <h3 className={`${CARD_TITLE} mb-2`}>{item.title}</h3>
                <p className={CARD_COPY}>{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </MarketingSection>

      <MarketingSection>
        <div className={SPLIT}>
          <SectionHeading align="left" title={TEAM.heading} className="mb-0" />
          <div>
            <p className={`${CARD_COPY} max-w-[60ch]`}>{TEAM.body}</p>
            {TEAM.members.length > 0 && (
              <div className="mt-8 grid sm:grid-cols-2 gap-x-8 gap-y-6">
                {TEAM.members.map((m) => (
                  <div key={m.name} className="flex items-center gap-3">
                    <Avatar name={m.name} size="lg" />
                    <div>
                      <p className="text-body font-medium text-[var(--text-primary)]">{m.name}</p>
                      <p className="text-caption font-mono text-[var(--text-secondary)]">{m.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </MarketingSection>

      <MarketingSection>
        <div className={SPLIT}>
          <SectionHeading align="left" title={VALUES.heading} lead={VALUES.lede} className="mb-0" />
          <div className="grid md:grid-cols-2 gap-x-10 gap-y-8">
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

      <MarketingSection>
        <div className={SPLIT}>
          <SectionHeading align="left" title={DETAILS.heading} className="mb-0" />
          <dl className="font-mono text-body">
            {DETAILS.rows.map((row) => (
              <div key={row.label} className="flex justify-between gap-4 py-3 border-b border-[var(--border-subtle)]">
                <dt className="text-[var(--text-secondary)]">{row.label}</dt>
                <dd className="text-[var(--text-primary)] text-right">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </MarketingSection>

      <ClosingCta title={CTA.heading} lead={CTA.body} primary={CTA.primary} secondary={CTA.secondary} />
    </>
  )
}
