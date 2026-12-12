// The shared marketing pieces (DESIGN.md §9, owner picks 2026-12-12,
// marketing pass): hero, eyebrow, crumbs, sections, FAQ, plan rows,
// content cards, related grid and the closing band.
import { describe, test, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MarketingHero from '../components/marketing/MarketingHero'
import Eyebrow from '../components/marketing/Eyebrow'
import MarketingSection, { SectionHeading } from '../components/marketing/MarketingSection'
import FaqSection from '../components/marketing/FaqSection'
import ClosingCta from '../components/marketing/ClosingCta'
import PlanRow, { PlanList } from '../components/marketing/PlanRow'
import ContentCard from '../components/marketing/ContentCard'
import RelatedSection from '../components/marketing/RelatedSection'
import Breadcrumb from '../components/ui/Breadcrumb'

const wrap = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('Eyebrow', () => {
  test('mono caps, caption, secondary, the eyebrow tracking token', () => {
    wrap(<Eyebrow>Pricing</Eyebrow>)
    const el = screen.getByText('Pricing')
    for (const c of ['font-mono', 'text-caption', 'uppercase', 'tracking-eyebrow', 'text-[var(--text-secondary)]']) {
      expect(el).toHaveClass(c)
    }
  })
})

describe('MarketingHero', () => {
  test('centred: eyebrow, one h1 at the one weight, lead, primary then secondary CTA', () => {
    wrap(
      <MarketingHero
        eyebrow="Features"
        title="Everything the board does"
        lead="A lead."
        actions={[
          { label: 'Start free', to: '/onboarding' },
          { label: 'See pricing', to: '/pricing' },
        ]}
      />,
    )
    const h1 = screen.getByRole('heading', { level: 1 })
    expect(h1).toHaveClass('font-heading', 'font-[425]', 'text-mk-display', 'mx-auto')
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByText('Features')).toHaveClass('tracking-eyebrow')
    expect(screen.getByText('A lead.')).toHaveClass('text-mk-lead')
    const start = screen.getByRole('link', { name: 'Start free' })
    const pricing = screen.getByRole('link', { name: 'See pricing' })
    expect(start).toHaveAttribute('href', '/onboarding')
    expect(start.className).toContain('btn-primary-bg')
    expect(pricing.className).toContain('fill-secondary')
    expect(h1.closest('section')).toHaveClass('pt-(--hero-top)', 'pb-(--section-gap)')
  })

  test('left: no centring; size picks the h1 role', () => {
    wrap(<MarketingHero align="left" size="title" title="About" />)
    const h1 = screen.getByRole('heading', { level: 1 })
    expect(h1).toHaveClass('text-mk-title')
    expect(h1).not.toHaveClass('mx-auto')
  })

  test('detail pages: the breadcrumb takes the label slot, with router links', () => {
    wrap(
      <MarketingHero
        eyebrow="Ignored"
        crumbs={[{ label: 'Templates', to: '/templates' }, { label: 'Job hunt' }]}
        title="Job hunt"
      />,
    )
    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(nav).toHaveClass('font-mono', 'text-caption')
    expect(within(nav).getByRole('link', { name: 'Templates' })).toHaveAttribute('href', '/templates')
    expect(within(nav).getByText('Job hunt')).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByText('Ignored')).toBeNull()
  })

  test('href actions render a plain <a> (mailto, in-page anchors)', () => {
    wrap(<MarketingHero title="T" actions={[{ label: 'Email', href: 'mailto:a@b.c' }, { label: 'How', to: '#how' }]} />)
    expect(screen.getByRole('link', { name: 'Email' })).toHaveAttribute('href', 'mailto:a@b.c')
    expect(screen.getByRole('link', { name: 'How' })).toHaveAttribute('href', '#how')
  })
})

describe('MarketingSection / SectionHeading', () => {
  test('page container, section gap below, lands under the nav', () => {
    const { container } = wrap(<MarketingSection id="x">a</MarketingSection>)
    const s = container.querySelector('section')
    expect(s).toHaveClass('page-container', 'pb-(--section-gap)', 'scroll-mt-(--mk-nav-h)')
    expect(s).not.toHaveClass('band')
  })

  test('band and padTop pad both ends', () => {
    const { container } = wrap(
      <>
        <MarketingSection band>a</MarketingSection>
        <MarketingSection padTop>b</MarketingSection>
      </>,
    )
    const [a, b] = container.querySelectorAll('section')
    expect(a).toHaveClass('band', 'py-(--section-gap)')
    expect(b).toHaveClass('py-(--section-gap)')
  })

  test('heading: h2 in the section role, lead in the lead role', () => {
    wrap(<SectionHeading title="Compare plans" lead="Same boards." />)
    expect(screen.getByRole('heading', { level: 2 })).toHaveClass('text-mk-section', 'font-[425]')
    expect(screen.getByText('Same boards.')).toHaveClass('text-mk-lead')
  })
})

describe('FaqSection', () => {
  const items = [{ q: 'One?', a: 'Yes.' }, { q: 'Two?', a: 'See', link: { label: 'security', to: '/security' } }]

  test('renders an h2 and one row per item, page surface by default', () => {
    const { container } = wrap(<FaqSection items={items} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Frequently asked questions' })).toBeInTheDocument()
    expect(screen.getAllByRole('button')).toHaveLength(2)
    expect(container.querySelector('section')).not.toHaveClass('band')
    expect(screen.getByRole('link', { name: 'security' })).toHaveAttribute('href', '/security')
  })

  test('band when asked; nothing when empty', () => {
    const { container } = wrap(<FaqSection items={items} band />)
    expect(container.querySelector('section')).toHaveClass('band')
    const empty = wrap(<FaqSection items={[]} />)
    expect(empty.container.querySelector('section')).toBeNull()
  })
})

describe('ClosingCta', () => {
  test('a full-bleed raised band: h2, lead, primary + secondary CTA', () => {
    const { container } = wrap(
      <ClosingCta
        title="Didn’t find it?"
        lead="Write to us."
        primary={{ label: 'Email support', href: 'mailto:help@x.y' }}
        secondary={{ label: 'Check status', to: '/status' }}
      />,
    )
    expect(container.querySelector('section')).toHaveClass('band', 'py-(--section-gap)', 'text-center')
    expect(screen.getByRole('heading', { level: 2 })).toHaveClass('text-mk-section')
    expect(screen.getByText('Write to us.')).toHaveClass('text-mk-lead')
    const email = screen.getByRole('link', { name: 'Email support' })
    expect(email).toHaveAttribute('href', 'mailto:help@x.y')
    expect(email.className).toContain('h-control-lg')
    expect(screen.getByRole('link', { name: 'Check status' })).toHaveAttribute('href', '/status')
  })
})

describe('PlanRow', () => {
  test('a 14rem name column, the copy role and an optional CTA', () => {
    const { container } = wrap(<PlanRow name="Pro" body="Every write." cta={{ label: 'Start Pro trial', to: '/onboarding' }} />)
    expect(container.firstChild.className).toContain('sm:grid-cols-[14rem_1fr]')
    expect(screen.getByRole('heading', { level: 3, name: 'Pro' })).toBeInTheDocument()
    expect(screen.getByText('Every write.')).toHaveClass('text-mk-copy')
    expect(screen.getByRole('link', { name: 'Start Pro trial' })).toHaveAttribute('href', '/onboarding')
  })

  test('PlanList skips missing plans', () => {
    wrap(<PlanList plans={[{ name: 'Free', body: 'a' }, null]} />)
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(1)
  })
})

describe('ContentCard', () => {
  test('a linked card hovers and shows its trailing label', () => {
    wrap(<ContentCard to="/features/pill" title="The pill" body="Type." linkLabel="Explore" />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/features/pill')
    expect(link).toHaveClass('rounded-3xl', 'p-6', 'sm:p-8', 'hover:bg-[var(--surface-raised)]', 'duration-(--dur-hover-long)')
    expect(screen.getByText('Explore →')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3 })).toHaveClass('font-heading', 'text-heading')
  })

  test('a card that is not a link has no hover and no trailing label', () => {
    const { container } = wrap(<ContentCard title="Notes" body="Paste." linkLabel="Explore" />)
    expect(screen.queryByRole('link')).toBeNull()
    expect(container.firstChild.className).not.toContain('hover:')
    expect(screen.queryByText('Explore →')).toBeNull()
  })
})

describe('RelatedSection', () => {
  test('heading style and grid columns from the count; nothing when empty', () => {
    const { container } = wrap(
      <RelatedSection title="More like this" count={2}>
        <div>a</div>
        <div>b</div>
      </RelatedSection>,
    )
    expect(screen.getByRole('heading', { level: 2, name: 'More like this' })).toHaveClass('text-page-title')
    expect(container.querySelector('.grid').className).toContain('sm:grid-cols-2')
    const empty = wrap(<RelatedSection title="More" count={0} />)
    expect(empty.container.querySelector('section')).toBeNull()
  })
})

describe('Breadcrumb `to`', () => {
  test('a `to` crumb is a router link', () => {
    wrap(<Breadcrumb items={[{ label: 'Compare', to: '/compare' }, { label: 'Kolumn vs Trello' }]} />)
    expect(screen.getByRole('link', { name: 'Compare' })).toHaveAttribute('href', '/compare')
  })
})
