function mergeClassNames(...parts) {
  return parts.filter(Boolean).join(' ')
}

// claude.ai's usage meter (Settings → Usage, measured 2026-12-10): an 8px
// pill whose track is the bar's own colour at 12% plus a faint inset ring,
// and a solid bar. Neutral swaps the tint for --fill-secondary and the bar
// for --ink (text tokens are never fills, DESIGN.md §1). Warning is honey,
// danger red — the meaning colours (§1); claude.ai's accent-blue credit bar
// has no Kolumn use (blue is links / focus).
const TONES = {
  neutral: { track: 'bg-[var(--fill-secondary)]', bar: 'bg-[var(--ink)]' },
  warning: {
    track: 'bg-[color-mix(in_srgb,var(--color-honey)_12%,transparent)]',
    bar: 'bg-[var(--color-honey)]',
  },
  danger: {
    track: 'bg-[color-mix(in_srgb,var(--color-red)_12%,transparent)]',
    bar: 'bg-[var(--color-red)]',
  },
}

// md = claude.ai's 8px; sm = 4px for tight spots (a card face).
const SIZES = { sm: 'h-1', md: 'h-2' }

/**
 * Progress — a determinate meter. `label` (e.g. "79%", "$439 / $500")
 * shows after the bar in 13px secondary and is the bar's aria-valuetext;
 * name the bar with aria-label / aria-labelledby.
 */
export default function Progress({
  value = 0,
  max = 100,
  tone = 'neutral',
  size = 'md',
  label,
  className = '',
  ...rest
}) {
  const safeMax = max > 0 ? max : 100
  const clamped = Math.min(Math.max(Number(value) || 0, 0), safeMax)
  const pct = (clamped / safeMax) * 100
  const t = TONES[tone] || TONES.neutral

  const bar = (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={clamped}
      aria-valuetext={typeof label === 'string' ? label : undefined}
      className={mergeClassNames(
        'relative w-full overflow-hidden rounded-full shadow-[inset_0_0_0_1px_var(--border-subtle)]',
        SIZES[size] || SIZES.md,
        t.track,
        label == null ? className : '',
      )}
      {...rest}
    >
      <div data-progress-fill className={mergeClassNames('h-full rounded-full', t.bar)} style={{ width: `${pct}%` }} />
    </div>
  )

  if (label == null) return bar
  return (
    <div className={mergeClassNames('flex items-center gap-[var(--gap-sm)]', className)}>
      {bar}
      <span className="shrink-0 text-footnote tabular-nums text-[var(--text-secondary)]">{label}</span>
    </div>
  )
}
