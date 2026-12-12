import { Check } from '@phosphor-icons/react'
import MarketingAction from './MarketingAction'

// A "what each plan includes" row (Features hub, feature pages): plan name
// with a lime check in a 14rem column, the summary and an optional CTA
// beside it (DESIGN.md §9, owner pick 2026-12-12: one 14rem column).
export default function PlanRow({ name, body, cta }) {
  return (
    <div className="py-6 grid sm:grid-cols-[14rem_1fr] gap-3 sm:gap-8 items-start">
      <h3 className="font-heading font-[425] text-heading text-[var(--text-primary)] flex items-center gap-2">
        <Check size={20} className="text-[var(--accent-lime-dark)]" aria-hidden="true" />
        {name}
      </h3>
      <div>
        <p className="text-mk-copy text-[var(--text-secondary)]">{body}</p>
        {cta && <MarketingAction action={cta} size="marketing" className="mt-4" />}
      </div>
    </div>
  )
}

// The rows' list: hairlines between them, a 3xl column.
export function PlanList({ plans }) {
  const rows = plans.filter(Boolean)
  if (rows.length === 0) return null
  return (
    <div className="max-w-3xl mx-auto divide-y divide-[var(--border-subtle)]">
      {rows.map((plan) => (
        <PlanRow key={plan.name} {...plan} />
      ))}
    </div>
  )
}
