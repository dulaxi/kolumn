import { MarketingActions } from './MarketingAction'

// The closing band every marketing page ends with (DESIGN.md §9, owner pick
// 2026-12-12, marketing pass): full-bleed --surface-raised, centred, an h2
// `text-mk-section`, one `text-mk-lead` line, a primary `Button size="cta"`
// and an optional secondary one. Actions are `{ label, to }` or
// `{ label, href }`.
export default function ClosingCta({ title, lead, primary, secondary }) {
  const actions = [primary, secondary].filter(Boolean)
  return (
    <section className="page-container band py-(--section-gap) text-center">
      <h2 className="font-heading font-[425] text-mk-section tracking-tight text-[var(--text-primary)] max-w-3xl mx-auto">
        {title}
      </h2>
      {lead && <p className="mt-4 text-mk-lead text-[var(--text-secondary)] max-w-2xl mx-auto">{lead}</p>}
      <MarketingActions actions={actions} className="mt-8 flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3" />
    </section>
  )
}
