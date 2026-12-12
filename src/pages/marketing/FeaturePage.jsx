import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Sparkle, ChatCircle, Cube, Stack, ArrowsClockwise, MagnifyingGlass,
  Plus, ArrowsLeftRight, PencilSimple, CheckCircle, ListChecks, Columns,
  Question, Clock, Users, Cards, Star, ShieldCheck, Check, ArrowUp,
} from '@phosphor-icons/react'
import SegmentedControl from '../../components/ui/SegmentedControl'
import { USER_BUBBLE } from '../../constants/chatStyles'
import MarketingHero from '../../components/marketing/MarketingHero'
import MarketingSection, { SectionHeading } from '../../components/marketing/MarketingSection'
import FaqSection from '../../components/marketing/FaqSection'
import ContentCard from '../../components/marketing/ContentCard'
import RelatedSection from '../../components/marketing/RelatedSection'
import { PlanList } from '../../components/marketing/PlanRow'
import ClosingCta from '../../components/marketing/ClosingCta'
import { FEATURE_PAGES } from '../../content/features'

// One component renders every /features/<slug> detail page — see
// docs/superpowers/specs/marketing/feature-page.md §3 for the template this
// follows: Hero → How it works → Try it → What it can do → Plans → FAQ →
// Related (the sibling feature) → Closing band. Section order and copy come entirely from
// FEATURE_PAGES[slug]; unknown slugs never reach here (routes are literal per slug).

// Covers every `icon` value used across FEATURE_PAGES: the six-up grid
// items and the sibling-banner icon (which reuses the hub's feature icons,
// e.g. 'Sparkle' for the pill, 'ChatCircle' for chat).
const ICONS = {
  Plus, ArrowsLeftRight, PencilSimple, CheckCircle, ListChecks, Columns,
  Question, Clock, Users, Cards, Star, ShieldCheck,
  Sparkle, ChatCircle, Cube, Stack, ArrowsClockwise, MagnifyingGlass,
}

function GridIcon({ name, ...props }) {
  const Icon = ICONS[name]
  return Icon ? <Icon {...props} /> : null
}

function Hero({ hero }) {
  return (
    <MarketingHero
      crumbs={[{ label: 'Features', to: '/features' }, { label: hero.tag }]}
      size="title"
      title={hero.h1}
      lead={hero.subhead}
      actions={[hero.cta]}
      note={
        <>
          {hero.availability}{' '}
          <Link
            to={hero.availabilityLink.to}
            className="underline underline-offset-2 hover:text-[var(--text-primary)] transition-colors duration-(--dur-hover-long)"
          >
            {hero.availabilityLink.label} →
          </Link>
        </>
      }
      aside={<HeroDemo demo={hero.demo} />}
    />
  )
}

function HeroDemo({ demo }) {
  if (!demo) return null
  const isPill = 'input' in demo
  return (
    <div className="max-w-2xl mx-auto rounded-3xl border border-[var(--border-default)] bg-[var(--surface-raised)] p-6 sm:p-8 text-left">
      {isPill ? (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] p-3.5">
          <div className="flex items-center gap-2 text-prose leading-[inherit] text-[var(--text-primary)] mb-3">
            <span className="flex-1">{demo.input}</span>
            <span className="shrink-0 flex items-center justify-center w-8 h-8 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]">
              <ArrowUp size={16} weight="bold" />
            </span>
          </div>
          <div className="border-t border-[var(--border-subtle)] pt-3 flex flex-col gap-1.5 font-mono text-caption leading-[inherit]">
            {demo.rows.map((row) => (
              <div key={row.label} className="flex items-start gap-2 text-[var(--text-secondary)]">
                <Check size={13} weight="bold" className="shrink-0 mt-0.5 text-[var(--accent-lime-dark)]" />
                <span>{row.label}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="self-end max-w-[85%] rounded-xl bg-[var(--surface-hover)] px-3.5 py-2.5 text-body text-[var(--text-primary)]">
            {demo.question}
          </div>
          <div className="max-w-[90%] rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] px-3.5 py-2.5 text-body text-[var(--text-secondary)] leading-relaxed">
            {demo.answer}
          </div>
          <div className="flex flex-wrap gap-2 pl-1">
            {demo.cards.map((title) => (
              <span key={title} className="inline-flex items-center h-7 px-2.5 rounded-lg border border-[var(--border-default)] bg-[var(--surface-raised)] font-mono text-micro text-[var(--text-secondary)]">
                {title}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function HowItWorks({ rows }) {
  if (!rows?.length) return null
  return (
    <MarketingSection>
      <SectionHeading title="How it works" />
      <div className="flex flex-col gap-14 max-w-3xl mx-auto">
        {rows.map((row, i) => (
          <div key={row.h3} className="grid sm:grid-cols-[3rem_1fr] gap-4 sm:gap-6">
            <div className="hidden sm:flex items-center justify-center w-12 h-12 rounded-xl border border-[var(--border-default)] bg-[var(--surface-raised)] font-mono text-body text-[var(--text-muted)]">
              {String(i + 1).padStart(2, '0')}
            </div>
            <div>
              <h3 className="font-heading font-[425] text-page-title text-[var(--text-primary)] mb-2">{row.h3}</h3>
              <p className="text-mk-copy text-[var(--text-secondary)]">{row.body}</p>
            </div>
          </div>
        ))}
      </div>
    </MarketingSection>
  )
}

function TryIt({ tabs, slug }) {
  const [active, setActive] = useState(tabs?.[0]?.key)
  const tab = tabs?.find((t) => t.key === active) || tabs?.[0]
  if (!tab) return null
  return (
    <MarketingSection>
      <SectionHeading title="Try it" className="mb-8" />
      <div className="flex justify-center mb-8">
        <SegmentedControl
          ariaLabel="Example prompts"
          options={tabs.map((t) => ({ value: t.key, label: t.label }))}
          value={active}
          onChange={setActive}
        />
      </div>
      <div className="rounded-3xl md:rounded-panel border border-[var(--border-default)] bg-[var(--surface-raised)] p-8 md:p-16 max-w-4xl mx-auto">
        {/* Chat's example is a sent message — the real chat's mauve bubble.
            The pill's examples are commands, so they keep the mono box. */}
        {slug === 'chat' ? (
          <div className="flex justify-end mb-8">
            <div className={`${USER_BUBBLE} whitespace-pre-line`}>{tab.prompt}</div>
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] px-5 py-4 mb-8 font-mono text-body leading-[inherit] text-[var(--text-primary)] whitespace-pre-line">
            {tab.prompt}
          </div>
        )}
        <div className="grid sm:grid-cols-2 gap-4 sm:gap-8">
          <h3 className="font-heading font-[425] text-page-title text-[var(--text-primary)]">{tab.h3}</h3>
          <p className="text-mk-copy text-[var(--text-secondary)]">{tab.body}</p>
        </div>
      </div>
    </MarketingSection>
  )
}

function WhatItCanDo({ grid }) {
  if (!grid?.length) return null
  return (
    <MarketingSection>
      <SectionHeading title="What it can do" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-10 [&>*:not(:nth-child(3n+1))]:sm:border-l [&>*:not(:nth-child(3n+1))]:sm:border-[var(--border-subtle)] [&>*:not(:nth-child(3n+1))]:sm:pl-8">
        {grid.map((item) => (
          <div key={item.h3}>
            <GridIcon name={item.icon} size={24} weight="regular" className="text-[var(--text-secondary)] mb-3" />
            <h3 className="font-heading font-[425] text-heading text-[var(--text-primary)] mb-1.5">{item.h3}</h3>
            <p className="text-mk-copy text-[var(--text-secondary)]">{item.body}</p>
          </div>
        ))}
      </div>
    </MarketingSection>
  )
}

function Plans({ plans }) {
  const rows = [plans?.free, plans?.pro].filter(Boolean)
  if (rows.length === 0) return null
  return (
    <MarketingSection>
      <SectionHeading title="Plans" />
      <PlanList plans={rows} />
    </MarketingSection>
  )
}

// The other feature, as the page's related grid (DESIGN.md §9: every detail
// page ends with its related grid, then the closing band).
function Related({ sibling }) {
  return (
    <RelatedSection title="Related features" count={sibling ? 1 : 0} padTop>
      {sibling && (
        <ContentCard
          to={sibling.cta.to}
          icon={<GridIcon name={sibling.icon} size={24} />}
          title={sibling.h3}
          body={sibling.body}
          linkLabel={sibling.cta.label}
        />
      )}
    </RelatedSection>
  )
}

export default function FeaturePage({ slug: slugProp }) {
  const params = useParams()
  const slug = slugProp || params.slug
  const page = FEATURE_PAGES[slug]

  if (!page) return null

  return (
    <>
      <Hero hero={page.hero} />
      <HowItWorks rows={page.rows} />
      <TryIt tabs={page.tabs} slug={slug} />
      <WhatItCanDo grid={page.grid} />
      <Plans plans={page.plans} />
      <FaqSection items={page.faq} band />
      <Related sibling={page.sibling} />
      <ClosingCta title={page.closing.h2} lead={page.closing.lead} primary={page.closing.cta} />
    </>
  )
}
