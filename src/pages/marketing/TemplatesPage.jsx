import { useMemo, useState } from 'react'
import Button from '../../components/ui/Button'
import SegmentedControl from '../../components/ui/SegmentedControl'
import InlineNotice from '../../components/ui/InlineNotice'
import MarketingHero from '../../components/marketing/MarketingHero'
import MarketingSection from '../../components/marketing/MarketingSection'
import Eyebrow from '../../components/marketing/Eyebrow'
import FaqSection from '../../components/marketing/FaqSection'
import ClosingCta from '../../components/marketing/ClosingCta'
import TemplateTile from '../../components/templates/TemplateTile'
import { TEMPLATES, TEMPLATE_FAQ } from '../../content/templates'

// /templates — the gallery. Spec: docs/superpowers/specs/marketing/templates.md §G1-G6.
// Chip row replaces the source's 304px filter rail (12 tiles don't justify one).
// Hero → gallery → FAQ → closing band ("Don't see yours?").

const CHIP_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'personal', label: 'Personal' },
  { value: 'team', label: 'Team' },
]

export default function TemplatesPage() {
  const [use, setUse] = useState('all')

  const visible = useMemo(
    () => (use === 'all' ? TEMPLATES : TEMPLATES.filter((t) => t.use === use)),
    [use],
  )

  return (
    <>
      <MarketingHero
        eyebrow="Templates"
        title="Boards that start with the right columns"
        lead="Pick a template, get a board with columns and a few starter cards already on it. Rename anything, delete anything — it’s a normal board from the first second."
      />

      <MarketingSection id="gallery">
        <h2 className="sr-only">Templates</h2>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <Eyebrow as="span">Templates · {TEMPLATES.length}</Eyebrow>
          <SegmentedControl ariaLabel="Filter by use" options={CHIP_OPTIONS} value={use} onChange={setUse} />
        </div>

        {visible.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visible.map((template) => (
              <TemplateTile key={template.slug} template={template} />
            ))}
          </div>
        ) : (
          <InlineNotice
            variant="info"
            action={
              <Button variant="ghost" size="sm" onClick={() => setUse('all')}>
                Clear filters
              </Button>
            }
          >
            Nothing matches that. Try another word, or clear the filters.
          </InlineNotice>
        )}
      </MarketingSection>

      <FaqSection items={TEMPLATE_FAQ} />

      <ClosingCta
        title="Don’t see yours? Start blank."
        lead="Type “set up a board for a podcast launch” into the pill on any board and Kolumn adds the first cards for you. Templates are just a head start."
        primary={{ label: 'Create a free account', to: '/onboarding' }}
      />
    </>
  )
}
