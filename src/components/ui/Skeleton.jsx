import { useEffect, useState } from 'react'
import { acquireSkeleton, releaseSkeleton, skeletonWaitLeft } from './skeletonClock'

function mergeClassNames(...parts) {
  return parts.filter(Boolean).join(' ')
}

const VARIANTS = {
  block: 'rounded-md',
  line: 'rounded-md h-3.5',
  circle: 'rounded-full',
  pill: 'rounded-full h-6',
}

const TONES = {
  // Default subtle: surface-raised. .animate-skeleton (index.css) keeps it
  // invisible for the first 500ms, so a fast load never flashes grey
  // (pick 9), then breathes 1 → 0.6 over 2s like claude.ai's (pick 33).
  default: 'bg-[var(--surface-raised)] animate-skeleton',
  // AI tone: lime/cream shimmer (matches the existing ai-skeleton-block)
  ai: 'ai-skeleton-block',
}

export default function Skeleton({
  variant = 'block',
  tone = 'default',
  width,
  height,
  className = '',
  style: styleProp,
  ...rest
}) {
  const waits = (TONES[tone] || TONES.default) === TONES.default
  // What is left of the load's shared 500ms wait, fixed at first render.
  const [waitLeft] = useState(() => (waits ? skeletonWaitLeft() : null))
  useEffect(() => {
    if (!waits) return undefined
    acquireSkeleton()
    return releaseSkeleton
  }, [waits])
  const style = {
    ...(waitLeft != null ? { '--skeleton-wait': `${waitLeft}ms` } : null),
    ...(width != null ? { width: typeof width === 'number' ? `${width}px` : width } : null),
    ...(height != null ? { height: typeof height === 'number' ? `${height}px` : height } : null),
    ...styleProp,
  }
  return (
    <span
      aria-hidden="true"
      className={mergeClassNames(
        'block',
        VARIANTS[variant] || VARIANTS.block,
        TONES[tone] || TONES.default,
        className,
      )}
      style={style}
      {...rest}
    />
  )
}
