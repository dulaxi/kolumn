import { CircleNotch } from '@phosphor-icons/react'
import { cn } from '../../utils/cn'

/**
 * Spinner — small animated loading indicator (Phosphor CircleNotch, spun).
 * Use for route-level / page-level loading fallbacks. Leave PlanCard's
 * inline CircleNotch and all Skeleton usages alone — this is for the
 * "waiting for the whole view" case.
 *
 * <Spinner />
 * <Spinner size={32} />
 */
export default function Spinner({ size = 20, className = '' }) {
  return (
    <CircleNotch
      size={size}
      aria-label="Loading"
      className={cn('animate-spin text-[var(--text-secondary)]', className)}
    />
  )
}
