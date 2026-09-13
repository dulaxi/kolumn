import { cloneElement, isValidElement, useLayoutEffect, useRef, useState } from 'react'

// Radiogroup-semantics segmented control (claude.ai-style): subtle track,
// sliding 1px-bordered thumb, one tab stop, arrow-key navigation with wrap.
// Note: the arrow-key handler SELECTS as it moves (roving selection), the
// standard radiogroup pattern.
export default function SegmentedControl({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
  // Whether the selected option's icon switches to Phosphor's fill weight.
  // On by default because that is how the Settings theme toggle and the
  // Solutions page read. Off where the icons are line drawings whose meaning
  // lives in their strokes — filling those turns a legible glyph into a blob,
  // and the sliding thumb already says which one is selected.
  fillSelectedIcon = true,
  // "This sits in a row of plain toolbar buttons, not on a page." Off by
  // default: a thumb inside a groove is what a segmented control is, and that
  // is how Settings and the marketing pages read it.
  //
  // On, it matches the buttons beside it on all four counts that otherwise
  // give it away — the track loses its inset so the thumb is a full-height
  // square rather than 4px shorter than its neighbours, the track picks up
  // their 1px shadow, the thumb drops a border no other control in the row
  // has, and an unselected segment hovers and presses like the buttons do.
  // Together they are one decision: stop looking like a widget dropped into
  // a toolbar.
  flush = false,
}) {
  const itemRefs = useRef({})
  const [thumb, setThumb] = useState(null) // { left, width } in px

  // Position the sliding thumb under the selected item. jsdom reports 0s
  // here, which is fine — the thumb is aria-hidden decoration.
  useLayoutEffect(() => {
    const el = itemRefs.current[value]
    if (!el) return
    setThumb({ left: el.offsetLeft, width: el.offsetWidth })
  }, [value, options])

  const selectedIndex = options.findIndex((o) => o.value === value)

  const moveSelection = (delta) => {
    const next = options[(selectedIndex + delta + options.length) % options.length]
    onChange(next.value)
    requestAnimationFrame(() => itemRefs.current[next.value]?.focus())
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault()
      moveSelection(1)
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault()
      moveSelection(-1)
    }
  }

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      className={`relative inline-flex h-8 items-stretch rounded-lg bg-[var(--surface-hover)] max-w-full overflow-x-auto ${
        // The shadow is buttonStyles' SHAPE verbatim — the track occupies a
        // button's slot in the row, so it casts a button's shadow.
        flush ? 'shadow-[0_1px_2px_rgba(27,27,24,0.05)]' : 'p-0.5'
      } ${className}`}
    >
      {thumb && (
        <span
          aria-hidden="true"
          className={`absolute transition-[left,width] duration-150 motion-reduce:transition-none ${
            // Flush, the thumb IS the track's full height, so it inherits the
            // track's radius; inset, it sits inside and takes the smaller one.
            //
            // The fill changes with it, and flush it depends on WHICH option is
            // selected. The thumb reports "departed from the default", not
            // merely "selected" — that is how the Filter button beside it
            // behaves, plain until filters are actually on. So the first
            // option, the resting state, keeps a plain --surface-card thumb,
            // and any other option takes the ink fill.
            //
            // --btn-primary-bg/-text rather than a literal black and white:
            // the pair inverts in dark mode (cream on ink) where a hardcoded
            // #1B1B18 thumb would swallow its own icon.
            //
            // --surface-card rather than --surface-raised, even though raised
            // is what the neighbouring buttons are filled with: in a toolbar
            // the track is overridden to --surface-raised too, so a raised
            // thumb would be the exact colour of the track it sits in and
            // disappear. White is the lightest thing that still reads against
            // it.
            //
            // Inset, none of this applies — there the thumb is a raised surface
            // marking a selection, not a control reporting state, so it is
            // --surface-card whichever option is chosen.
            //
            // Flush it also carries no shadow and no border. The track is the
            // object sitting in a button's slot and it casts the button's
            // shadow; a second shadow nested inside reads as two stacked
            // surfaces where there is one. Inset, the thumb genuinely does
            // float above its track, so there it keeps both.
            flush
              ? `top-0 bottom-0 rounded-lg ${
                  selectedIndex > 0 ? 'bg-[var(--btn-primary-bg)]' : 'bg-[var(--surface-card)]'
                }`
              : 'top-0.5 bottom-0.5 rounded-[6px] border border-[var(--border-default)] shadow-sm bg-[var(--surface-card)]'
          }`}
          style={{ left: thumb.left, width: thumb.width }}
        />
      )}
      {options.map((opt) => {
        const selected = opt.value === value
        // Selected segment flips its icon to Phosphor fill (app-wide
        // convention). Only component elements (Phosphor icons) get the
        // weight — a raw DOM element (e.g. <svg>) is left untouched.
        const icon = isValidElement(opt.icon) && typeof opt.icon.type !== 'string'
          ? cloneElement(opt.icon, { weight: selected && fillSelectedIcon ? 'fill' : 'regular' })
          : opt.icon
        return (
          <button
            key={opt.value}
            ref={(el) => {
              itemRefs.current[opt.value] = el
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={opt.ariaLabel}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(opt.value)}
            className={`relative z-[1] flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap px-3 text-sm transition-colors ${
              flush ? 'rounded-lg active:scale-[0.995]' : 'rounded-[6px]'
            } ${
              selected
                ? `font-medium ${
                    // On the ink thumb the glyph has to invert or it vanishes
                    // into its own background.
                    flush && selectedIndex > 0
                      ? 'text-[var(--btn-primary-text)]'
                      : 'text-[var(--text-primary)]'
                  }`
                // In a toolbar the unselected half should behave like the
                // buttons either side of it: full-strength text, and a hover
                // FILL rather than only a colour shift. The fill is on the
                // unselected half alone — segments sit above the thumb, so
                // giving the selected one a background paints over it.
                : flush
                  ? 'text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {icon}
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
