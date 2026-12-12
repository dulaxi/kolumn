import { Link } from 'react-router-dom'
import { Notepad, Envelope, ChatsCircle, Waveform } from '@phosphor-icons/react'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import InlineNotice from '../../components/ui/InlineNotice'
import MarketingHero from '../../components/marketing/MarketingHero'
import MarketingSection, { SectionHeading } from '../../components/marketing/MarketingSection'
import MarketingAction from '../../components/marketing/MarketingAction'
import ContentCard from '../../components/marketing/ContentCard'
import Eyebrow from '../../components/marketing/Eyebrow'
import FaqSection from '../../components/marketing/FaqSection'
import ClosingCta from '../../components/marketing/ClosingCta'
import { HERO, SOURCES, SOURCES_FOOTNOTE, STEPS, TIER_NOTE, INTEGRATIONS, FAQ } from '../../content/connectors'

// /connectors — "capture from anywhere." Spec:
// docs/superpowers/specs/marketing/connectors.md §3. Honesty rule: Kolumn
// has no OAuth integrations — the four SOURCES are paste/type flows, and
// the Integrations section says so plainly. The source page's DemoSlider
// section (§3.4) is intentionally not reproduced here: it lives as
// module-private code inside src/pages/LandingPage.jsx and lifting it out
// is separate work, not part of this page build.

const SOURCE_ICONS = { Notepad, Envelope, ChatsCircle, Waveform }

export default function ConnectorsPage() {
  return (
    <>
      <MarketingHero
        eyebrow="Connectors"
        title={HERO.h1}
        lead={HERO.subhead}
        actions={[HERO.primaryCta, HERO.secondaryCta]}
      />

      <MarketingSection>
        <SectionHeading
          title="Four kinds of text, one board"
          lead="You already wrote it somewhere. Paste it into a board’s pill and read the cards back."
        />
        {/* Not links, so no hover (DESIGN.md §9 Cards). */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {SOURCES.map((source) => {
            const Icon = SOURCE_ICONS[source.icon]
            return (
              <ContentCard
                key={source.id}
                icon={Icon && <Icon size={24} />}
                title={source.title}
                body={source.description}
              />
            )
          })}
        </div>
        <p className="text-caption text-[var(--text-secondary)] text-center mt-8">{SOURCES_FOOTNOTE}</p>
      </MarketingSection>

      <MarketingSection id="how-it-works">
        <SectionHeading title="How it works" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {STEPS.map((step) => (
            <div key={step.n}>
              <span className="font-mono text-caption text-[var(--text-secondary)] block mb-2">{step.n}</span>
              <h3 className="font-heading font-[425] text-heading text-[var(--text-primary)] mb-1.5">{step.title}</h3>
              <p className="text-mk-copy text-[var(--text-secondary)]">{step.body}</p>
            </div>
          ))}
        </div>
        <div className="max-w-3xl mx-auto">
          <InlineNotice
            variant="info"
            action={
              <Button asChild variant="ghost" size="sm">
                <Link to={TIER_NOTE.cta.to}>{TIER_NOTE.cta.label}</Link>
              </Button>
            }
          >
            {TIER_NOTE.body}
          </InlineNotice>
        </div>
      </MarketingSection>

      <MarketingSection>
        <SectionHeading title="Integrations" />
        <Card padding="lg" className="max-w-3xl mx-auto">
          <Eyebrow className="mb-3">{INTEGRATIONS.eyebrow}</Eyebrow>
          <p className="text-mk-copy text-[var(--text-secondary)] mb-6">{INTEGRATIONS.body}</p>
          <MarketingAction action={INTEGRATIONS.cta} variant="secondary" size="marketing" />
        </Card>
      </MarketingSection>

      <FaqSection items={FAQ} />

      <ClosingCta
        title="Paste it in. Read the cards back."
        lead="Nothing to connect first. The pill is on every board, on every plan."
        primary={HERO.primaryCta}
        secondary={{ label: 'See pricing', to: '/pricing' }}
      />
    </>
  )
}
