import MarketingHero from '../../components/marketing/MarketingHero'
import MarketingSection, { SectionHeading } from '../../components/marketing/MarketingSection'
import ClosingCta from '../../components/marketing/ClosingCta'
import { STATUS_COMPONENTS, STATE_COPY, overallStatus } from '../../content/status'

// /status — spec: docs/superpowers/specs/marketing/status.md §3. Kolumn has
// no monitoring provider wired up yet, so this page must never render a
// hardcoded "all systems operational" banner — see content/status.js's file
// header. Every component ships 'unknown' and the banner renders that
// honestly, with room for a future provider to replace the hardcoded
// `status` fields with live data.

export default function StatusPage() {
  const overall = overallStatus(STATUS_COMPONENTS)
  const state = STATE_COPY[overall]

  return (
    <>
      <MarketingHero
        align="left"
        size="title"
        title="Kolumn status"
        lead="Kolumn does not yet have live monitoring connected. This page lists what Kolumn depends on so you can tell what might be affected — it can’t yet tell you whether any of it is actually up."
      />

      <MarketingSection>
        <div className="max-w-[850px]">
          <div
            role="status"
            aria-live="polite"
            className={`rounded-field border border-[var(--border-default)] px-5 py-3.5 flex items-center gap-3 ${state.washClass}`}
          >
            <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${state.dotClass}`} aria-hidden="true" />
            <span className="font-heading font-[425] text-heading text-[var(--text-primary)] flex-1">{state.heading}</span>
          </div>

          <h2 className="sr-only">Components</h2>
          <div className="mt-6 rounded-3xl border border-[var(--border-default)] bg-[var(--surface-card)] divide-y divide-[var(--border-subtle)]">
            {STATUS_COMPONENTS.map((component) => {
              const componentState = STATE_COPY[component.status] || STATE_COPY.unknown
              return (
                <div key={component.id} className="px-5 py-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  <div className="min-w-0">
                    <p className="text-reading font-medium text-[var(--text-primary)]">{component.name}</p>
                    <p className="text-footnote text-[var(--text-secondary)]">{component.description}</p>
                  </div>
                  <span className="font-mono text-caption text-[var(--text-secondary)] shrink-0 flex items-center gap-1.5">
                    <span className={`h-1.5 w-1.5 rounded-full ${componentState.dotClass}`} aria-hidden="true" />
                    {componentState.statusLabel}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </MarketingSection>

      <MarketingSection>
        <SectionHeading
          align="left"
          title="Past incidents"
          lead="No incident history is tracked yet. Once a status provider is connected, incidents will be listed here as they happen."
          className="mb-0"
        />
      </MarketingSection>

      <ClosingCta
        title="Something else wrong?"
        lead="Status can’t answer it yet. Support can."
        primary={{ label: 'Visit support', to: '/support' }}
      />
    </>
  )
}
