import PlanCard from '../PlanCard'
import { PLANS } from '../../data/plans'

// Three plan cards, each capped at 384px and centred in a third of the
// page container (DESIGN.md §9), so they spread with the container.
export default function PlanGrid({ className = '' }) {
  return (
    <div className={`grid grid-cols-1 lg:grid-cols-3 gap-4 justify-items-center ${className}`}>
      {PLANS.map((plan) => (
        <PlanCard key={plan.id} plan={plan} mode="landing" className="w-full max-w-sm" />
      ))}
    </div>
  )
}
