import Tooltip from './Tooltip'
import { cn } from '../../utils/cn'

// One swatch look for every colour picker (owner, 2026-12-12, audit DS18):
// a 24px dot; the chosen one wears a 1px ink ring 2px out. It is drawn as an
// outline, so the gap is see-through on any surface (a ring-offset would have
// to name the surface behind it). No lime ring, no scale on hover.
// Focus: an unchosen dot gets the global focus ring (1px blue at its edge +
// halo, index.css); a chosen one turns its ring blue while focused.
const SWATCH =
  'size-6 shrink-0 rounded-full cursor-pointer ' +
  'transition-opacity duration-[var(--dur-hover)] ease-hover hover:opacity-90'
const SELECTED = 'outline-1 outline-offset-2 outline-[var(--ink)] focus-visible:outline-[var(--fill-accent)]'

/**
 * ColorSwatches — pick one colour from a row of round swatches.
 * `options`: `[{ value, color, label, tooltip? }]` — `color` is any CSS
 * colour (the palette's data hex or a `var(--…)`), `label` the swatch's
 * accessible name, `tooltip` an optional hover name. Each swatch is a toggle
 * button (`aria-pressed`) in a labelled group: Tab reaches each, Enter /
 * Space picks. `className` sets the layout (a wrapping row by default).
 */
export default function ColorSwatches({ options = [], value, onChange, ariaLabel, className = '' }) {
  return (
    <div role="group" aria-label={ariaLabel} className={cn('flex flex-wrap gap-2', className)}>
      {options.map((o) => {
        const selected = o.value === value
        const swatch = (
          <button
            key={o.value}
            type="button"
            aria-label={o.label}
            aria-pressed={selected}
            onClick={() => onChange?.(o.value)}
            className={cn(SWATCH, selected && SELECTED)}
            style={{ backgroundColor: o.color }}
          />
        )
        return o.tooltip ? (
          <Tooltip key={o.value} content={o.tooltip}>{swatch}</Tooltip>
        ) : swatch
      })}
    </div>
  )
}
