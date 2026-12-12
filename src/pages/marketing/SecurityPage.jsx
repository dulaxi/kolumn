import { ShieldCheck, UsersThree, Brain, Export, Key, LockKey, Cloud } from '@phosphor-icons/react'
import MarketingHero from '../../components/marketing/MarketingHero'
import MarketingSection, { SectionHeading } from '../../components/marketing/MarketingSection'
import ContentCard, { CARD_TITLE } from '../../components/marketing/ContentCard'
import FaqSection from '../../components/marketing/FaqSection'
import ClosingCta from '../../components/marketing/ClosingCta'
import {
  HERO,
  AT_A_GLANCE,
  CONTROLS,
  CERTIFICATIONS,
  SUBPROCESSORS,
  FAQ,
  CTA,
} from '../../content/security'

// /security — security.md §3. Every claim in content/security.js carries a
// `code` tag naming the file(s) that back it; this component only renders,
// it doesn't editorialize the claims. Static: no auth, no Supabase.
// At-a-glance and compliance facts are small tiles (16px, p-4); controls
// are content cards (DESIGN.md §9 Cards).

const ICONS = { ShieldCheck, UsersThree, Brain, Export, Key, LockKey, Cloud }

const SMALL_TILE = 'rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4'

function Icon({ name, size = 20 }) {
  const Cmp = ICONS[name]
  if (!Cmp) return null
  return <Cmp size={size} className="text-[var(--text-secondary)]" aria-hidden="true" />
}

export default function SecurityPage() {
  const visibleFaq = FAQ.filter((item) => item.a)

  return (
    <>
      <MarketingHero align="left" size="title" title={HERO.heading} lead={HERO.subhead} actions={[HERO.primary, HERO.secondary]} />

      <MarketingSection>
        <h2 className="sr-only">{AT_A_GLANCE.heading}</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {AT_A_GLANCE.items.map((item) => (
            <div key={item.id} className={SMALL_TILE}>
              <Icon name={item.icon} />
              <p className="font-mono text-caption text-[var(--text-secondary)] uppercase tracking-eyebrow mt-3 mb-1">{item.label}</p>
              <p className={CARD_TITLE}>{item.value}</p>
            </div>
          ))}
        </div>
      </MarketingSection>

      <MarketingSection>
        <SectionHeading align="left" title={CONTROLS.heading} lead={CONTROLS.lede} />
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {CONTROLS.items.map((item) => (
            <ContentCard key={item.id} icon={<Icon name={item.icon} />} title={item.title} body={item.body}>
              <p className="mt-4 font-mono text-caption text-[var(--text-secondary)]">In the app: {item.inApp}</p>
            </ContentCard>
          ))}
        </div>
      </MarketingSection>

      {CERTIFICATIONS.length > 0 && (
        <MarketingSection>
          <SectionHeading align="left" title="Compliance" />
          <div className="grid sm:grid-cols-3 gap-4">
            {CERTIFICATIONS.map((cert) => (
              <div key={cert.name} className={SMALL_TILE}>
                <p className={`${CARD_TITLE} mb-1`}>{cert.name}</p>
                <p className="font-mono text-caption text-[var(--text-secondary)]">
                  {cert.scope} · {cert.date}
                </p>
              </div>
            ))}
          </div>
        </MarketingSection>
      )}

      <MarketingSection>
        <SectionHeading align="left" title={SUBPROCESSORS.heading} lead={SUBPROCESSORS.lede} className="mb-8" />
        <div className="overflow-x-auto">
          <table className="w-full border-collapse font-mono text-body">
            <thead>
              <tr className="border-b border-[var(--border-subtle)]">
                {SUBPROCESSORS.columns.map((col) => (
                  <th key={col} scope="col" className="text-left text-caption uppercase tracking-eyebrow font-normal text-[var(--text-secondary)] py-2 pr-6">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SUBPROCESSORS.rows.map((row) => (
                <tr key={row.service} className="border-b border-[var(--border-subtle)]">
                  <th scope="row" className="text-left font-normal text-[var(--text-primary)] py-3 pr-6">{row.service}</th>
                  <td className="text-[var(--text-secondary)] py-3 pr-6">{row.does}</td>
                  <td className="text-[var(--text-secondary)] py-3">{row.sees}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </MarketingSection>

      <FaqSection title="Questions" items={visibleFaq} />

      <ClosingCta title={CTA.heading} lead={CTA.body} primary={CTA.primary} secondary={CTA.secondary} />
    </>
  )
}
