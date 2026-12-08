import PlanCard from '../PlanCard'
import { PLANS } from '../../data/plans'

// Plan cards reflow the way claude.com's do (DESIGN.md §9, measured
// 2026-12-07): the cards stretch to fill their column — never a fixed-width
// card with empty space beside it — one per row on a phone, two per row from
// 660, all three from 1024. With an odd count, the last card on a two-up row
// sits centred under the pair at the same width rather than stretching
// across both columns.
export default function PlanGrid({ className = '' }) {
  const oddLast = (i) => PLANS.length % 2 === 1 && i === PLANS.length - 1
  return (
    <div className={`grid grid-cols-1 min-[660px]:grid-cols-2 lg:grid-cols-3 gap-6 ${className}`}>
      {PLANS.map((plan, i) => (
        <PlanCard
          key={plan.id}
          plan={plan}
          mode="landing"
          className={
            oddLast(i)
              ? 'w-full min-[660px]:max-lg:col-span-2 min-[660px]:max-lg:justify-self-center min-[660px]:max-lg:w-[calc(50%-0.75rem)]'
              : 'w-full'
          }
        />
      ))}
    </div>
  )
}
