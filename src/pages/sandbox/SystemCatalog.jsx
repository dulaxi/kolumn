import { useState } from 'react'
import { Desktop, Moon, Sun } from '@phosphor-icons/react'
import SegmentedControl from '../../components/ui/SegmentedControl'
import Button from '../../components/ui/Button'
import { useSettingsStore } from '../../store/settingsStore'
import { TOKENS, colourGroups } from './catalogTokens'
import { Section, GRID, Sample, Caption } from './catalogParts'
import ComponentBlocks from './ComponentBlocks'

// Dev-only catalog of the design system: every token and every ui/
// primitive on one page, in whichever theme the toggle says. Route:
// /sandbox/system (registered behind import.meta.env.DEV in App.jsx).
// systemCatalog.test.jsx reads index.css and components/ui/ and fails when
// a token or primitive has no entry here.
//
// Class names below are written out in full (never built from a token
// name) so Tailwind's scanner sees them.

const TYPE_ROLES = [
  ['--text-micro', 'text-micro', 'Badges, eyebrows'],
  ['--text-caption', 'text-caption', 'Mono chrome, captions'],
  ['--text-footnote', 'text-footnote', 'Dense UI, tooltips, field errors'],
  ['--text-body', 'text-body', 'Default UI and body text'],
  ['--text-prose', 'text-prose', 'Chat and long-form reading'],
  ['--text-composer', 'text-composer', 'The board composer chips: 15 / 19, + 2px below = 21px'],
  ['--text-reading', 'text-reading', 'Large controls, marketing small copy'],
  ['--text-heading', 'text-heading', 'Section and dialog headings'],
  ['--text-page-title', 'text-page-title', 'Page titles'],
  ['--text-hero', 'text-hero', 'Home greeting, big numbers'],
]
const TYPE_CLASS = {
  'text-micro': 'text-micro',
  'text-caption': 'text-caption',
  'text-footnote': 'text-footnote',
  'text-body': 'text-body',
  'text-prose': 'text-prose',
  'text-composer': 'text-composer',
  'text-reading': 'text-reading',
  'text-heading': 'text-heading',
  'text-page-title': 'text-page-title',
  'text-hero': 'text-hero',
}
const MK_ROLES = [
  ['--text-mk-display', 'text-mk-display', 'text-mk-display'],
  ['--text-mk-title', 'text-mk-title', 'text-mk-title'],
  ['--text-mk-article', 'text-mk-article', 'text-mk-article'],
  ['--text-mk-section', 'text-mk-section', 'text-mk-section'],
  ['--text-mk-lead', 'text-mk-lead', 'text-mk-lead'],
  ['--text-mk-copy', 'text-mk-copy', 'text-mk-copy'],
]
const MK_CLASS = {
  'text-mk-display': 'text-mk-display',
  'text-mk-title': 'text-mk-title',
  'text-mk-article': 'text-mk-article',
  'text-mk-section': 'text-mk-section',
  'text-mk-lead': 'text-mk-lead',
  'text-mk-copy': 'text-mk-copy',
}
const FONTS = [
  ['--font-sans', 'font-sans', 'font-sans'],
  ['--font-heading', 'font-heading', 'font-heading'],
  ['--font-mono', 'font-mono', 'font-mono'],
  ['--font-logo', 'font-logo', 'font-logo'],
]
const FONT_CLASS = {
  'font-sans': 'font-sans',
  'font-heading': 'font-heading',
  'font-mono': 'font-mono',
  'font-logo': 'font-logo',
}
const RADII = [
  ['--radius-md', 'rounded-md', 'rounded-md'],
  ['--radius-lg', 'rounded-lg', 'rounded-lg'],
  ['--radius-field', 'rounded-field', 'rounded-field'],
  ['--radius-xl', 'rounded-xl', 'rounded-xl'],
  ['--radius-menu', 'rounded-menu', 'rounded-menu'],
  ['--radius-2xl', 'rounded-2xl', 'rounded-2xl'],
  ['--radius-bubble', 'rounded-bubble', 'rounded-bubble'],
  ['--radius-sheet', 'rounded-sheet', 'rounded-sheet'],
  ['--radius-3xl', 'rounded-3xl', 'rounded-3xl'],
  ['--radius-panel', 'rounded-panel', 'rounded-panel'],
  ['--radius-auth', 'rounded-auth', 'rounded-auth'],
]
const RADIUS_CLASS = Object.fromEntries(RADII.map(([, , c]) => [c, c]))
const HEIGHTS = [
  ['--spacing-control-xs', 'h-control-xs'],
  ['--spacing-control', 'h-control'],
  ['--spacing-control-lg', 'h-control-lg'],
  ['--spacing-bar', 'h-bar'],
]
const HEIGHT_CLASS = {
  'h-control-xs': 'h-control-xs',
  'h-control': 'h-control',
  'h-control-lg': 'h-control-lg',
  'h-bar': 'h-bar',
}
const SPACING = ['xs', 'sm', 'md', 'lg', 'xl']
const SHADOWS = [
  '--shadow-raised',
  '--shadow-overlay',
  '--shadow-dialog',
  '--shadow-settings',
  '--overlay-ring',
  '--focus-halo',
  '--focus-halo-danger',
]
const DURATIONS = [
  '--dur-hover',
  '--dur-editor-in',
  '--dur-fade-through-out',
  '--dur-overlay-out',
  '--dur-overlay-in',
  '--dur-modal-out',
  '--dur-toggle',
  '--dur-fade-through-in',
  '--dur-modal-in',
  '--dur-sheet-out',
  '--dur-drawer',
  '--dur-greeting-in',
  '--dur-shake',
  '--dur-skeleton-wait',
  '--dur-skeleton-breathe',
  '--dur-slide-in',
  // Outside ui/ (design debt, 2026-12-10; one per kind + value + easing)
  '--dur-hover-long',
  '--dur-expand',
  '--dur-reveal',
  '--dur-reveal-fade',
  '--dur-reveal-fade-delay',
  '--dur-crossfade',
]
const EASES = ['--ease-enter', '--ease-exit', '--ease-drawer', '--ease-hover', '--ease-standard', '--ease-fade', '--ease-decelerate', '--ease-out-quart', '--ease-snap', '--ease-opacity']

const val = (name) => TOKENS.get(name) ?? ''

function TypeSection() {
  return (
    <Section id="type" title="Type" note="Roles name what the text is for; each carries its own leading. Marketing sizes are fluid, so they follow the window width.">
      <div className="flex flex-col gap-[var(--gap-md)]">
        {TYPE_ROLES.map(([token, cls, use]) => (
          <Sample key={token} token={token} caption={`${cls} · ${val(token)} · ${use}`}>
            <p className={`${TYPE_CLASS[cls]} text-[var(--text-primary)]`}>Sphinx of black quartz, judge my vow</p>
          </Sample>
        ))}
        {MK_ROLES.map(([token, cls]) => (
          <Sample key={token} token={token} caption={`${cls} · fluid`}>
            <p className={`${MK_CLASS[cls]} font-heading text-[var(--text-primary)] truncate`}>Plan work together</p>
          </Sample>
        ))}
      </div>
      <h3 className="mt-[var(--gap-lg)] mb-[var(--gap-sm)] text-body font-medium text-[var(--text-primary)]">Typefaces</h3>
      <div className={GRID}>
        {FONTS.map(([token, cls]) => (
          <Sample key={token} token={token} caption={`${cls}`}>
            <p className={`${FONT_CLASS[cls]} text-heading text-[var(--text-primary)]`}>
              Aa Gg 123
            </p>
          </Sample>
        ))}
      </div>
    </Section>
  )
}

function ColourSection() {
  return (
    <Section id="colour" title="Colour" note="Every colour token in index.css, painted live from the variable — flip the theme to see the dark values.">
      {colourGroups().map((g) => (
        <div key={g.id} data-colour-group={g.id} className="mb-[var(--gap-lg)]">
          <h3 className="mb-[var(--gap-sm)] text-body font-medium text-[var(--text-primary)]">{g.title}</h3>
          <div className={GRID}>
            {g.tokens.map(({ name }) => (
              <Sample key={name} token={name}>
                <div className="h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-page)] overflow-hidden">
                  <div
                    className="h-full w-full flex items-center justify-center text-body font-medium"
                    style={g.id === 'text' ? { color: `var(${name})` } : { background: `var(${name})` }}
                  >
                    {g.id === 'text' && 'Aa'}
                  </div>
                </div>
              </Sample>
            ))}
          </div>
        </div>
      ))}
    </Section>
  )
}

function RadiusSection() {
  return (
    <Section id="radius" title="Radius" note="The named steps. Tailwind's default scale is cleared, so these are the only ones.">
      <div className={GRID}>
        {RADII.map(([token, cls]) => (
          <Sample key={token} token={token} caption={`${cls} · ${val(token)}`}>
            <div className={`${RADIUS_CLASS[cls]} h-16 border border-[var(--border-default)] bg-[var(--surface-card)]`} />
          </Sample>
        ))}
      </div>
    </Section>
  )
}

function SizingSection() {
  return (
    <Section id="sizing" title="Control heights and spacing">
      <h3 className="mb-[var(--gap-sm)] text-body font-medium text-[var(--text-primary)]">Control heights</h3>
      <div className={GRID}>
        {HEIGHTS.map(([token, cls]) => (
          <Sample key={token} token={token} caption={`${cls} · ${val(token)}`}>
            <div className={`${HEIGHT_CLASS[cls]} rounded-lg bg-[var(--fill-secondary)] flex items-center px-3 text-body text-[var(--text-primary)]`}>Control</div>
          </Sample>
        ))}
      </div>
      <h3 className="mt-[var(--gap-lg)] mb-[var(--gap-sm)] text-body font-medium text-[var(--text-primary)]">Padding steps</h3>
      <div className={GRID}>
        {SPACING.map((s) => (
          <Sample key={s} token={`--pad-${s}`} caption={`--pad-${s} · ${val(`--pad-${s}`)}`}>
            <div className="inline-block rounded-lg bg-[var(--fill-secondary)]" style={{ padding: `var(--pad-${s})` }}>
              <div className="h-6 w-16 rounded-md bg-[var(--surface-card)] border border-[var(--border-default)]" />
            </div>
          </Sample>
        ))}
      </div>
      <h3 className="mt-[var(--gap-lg)] mb-[var(--gap-sm)] text-body font-medium text-[var(--text-primary)]">Gap steps</h3>
      <div className={GRID}>
        {SPACING.map((s) => (
          <Sample key={s} token={`--gap-${s}`} caption={`--gap-${s} · ${val(`--gap-${s}`)}`}>
            <div className="flex" style={{ gap: `var(--gap-${s})` }}>
              <div className="h-6 w-6 rounded-md bg-[var(--fill-secondary-active)]" />
              <div className="h-6 w-6 rounded-md bg-[var(--fill-secondary-active)]" />
            </div>
          </Sample>
        ))}
      </div>
    </Section>
  )
}

function ShadowSection() {
  return (
    <Section id="shadow" title="Shadows, ring and focus" note="Overlays sit on an inset ring plus a shadow; focus is a halo.">
      <div className={GRID}>
        {SHADOWS.map((token) => (
          <Sample key={token} token={token}>
            <div className="h-16 rounded-xl bg-[var(--surface-popover)]" style={{ boxShadow: `var(${token})` }} />
          </Sample>
        ))}
      </div>
    </Section>
  )
}

function MotionSection() {
  const [play, setPlay] = useState(false)
  return (
    <Section id="motion" title="Motion" note="Play runs every bar once with its own duration (and --ease-enter), then press again to reverse. Easings run on the --dur-modal-in bar.">
      <Button variant="secondary" onClick={() => setPlay((p) => !p)}>{play ? 'Reverse' : 'Play'}</Button>
      <div className="mt-[var(--gap-md)] grid grid-cols-[repeat(auto-fill,minmax(18rem,1fr))] gap-[var(--gap-md)]">
        {DURATIONS.map((token) => (
          <Sample key={token} token={token} caption={`${token} · ${val(token)}`}>
            <div className="h-2 rounded-full bg-[var(--fill-secondary)] overflow-hidden">
              <div
                className={`h-full origin-left rounded-full bg-[var(--ink)] transition-transform ${play ? 'scale-x-100' : 'scale-x-0'}`}
                style={{ transitionDuration: `var(${token})`, transitionTimingFunction: 'var(--ease-enter)' }}
              />
            </div>
          </Sample>
        ))}
        {EASES.map((token) => (
          <Sample key={token} token={token} caption={`${token} · ${val(token)}`}>
            <div className="h-2 rounded-full bg-[var(--fill-secondary)] overflow-hidden">
              <div
                className={`h-full origin-left rounded-full bg-[var(--ink)] transition-transform ${play ? 'scale-x-100' : 'scale-x-0'}`}
                style={{ transitionDuration: 'var(--dur-drawer)', transitionTimingFunction: `var(${token})` }}
              />
            </div>
          </Sample>
        ))}
      </div>
    </Section>
  )
}

export default function SystemCatalog() {
  const theme = useSettingsStore((s) => s.theme)
  const setTheme = useSettingsStore((s) => s.setTheme)
  return (
    <div className="min-h-screen bg-[var(--surface-page)] text-[var(--text-primary)] font-sans">
      <header className="sticky top-0 z-30 border-b border-[var(--border-default)] bg-[var(--surface-page)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-[var(--gap-md)] px-[var(--pad-xl)] py-[var(--pad-md)]">
          <div className="min-w-0">
            <h1 className="font-heading text-heading text-[var(--text-primary)]">Design system</h1>
            <Caption>/sandbox/system · dev only</Caption>
          </div>
          <SegmentedControl
            ariaLabel="Theme"
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'system', icon: <Desktop size={16} />, ariaLabel: 'System' },
              { value: 'light', icon: <Sun size={16} />, ariaLabel: 'Light' },
              { value: 'dark', icon: <Moon size={16} />, ariaLabel: 'Dark' },
            ]}
          />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-[var(--pad-xl)] pb-[var(--gap-xl)]">
        <TypeSection />
        <ColourSection />
        <RadiusSection />
        <SizingSection />
        <ShadowSection />
        <MotionSection />
        <ComponentBlocks />
      </main>
    </div>
  )
}
