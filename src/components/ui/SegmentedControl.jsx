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
  // On, it matches the SHAPE of the buttons beside it, on the counts that
  // otherwise give it away — the track loses its inset so the thumb is a
  // full-height square rather than 4px shorter than its neighbours, the track
  // picks up their 1px shadow, the thumb drops a border no other control in
  // the row has, and segments take their press. One decision: stop looking
  // like a widget dropped into a toolbar.
  //
  // It does NOT match their hover, and that is not an oversight. Those
  // buttons fill with --surface-hover, which is darker than this control's
  // selection wash — a hovered half would read as more selected than the
  // selected one. A radiogroup also has a state to protect that a plain
  // button does not. So hover here is a colour shift on the glyph only.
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
      className={`relative inline-flex h-control items-stretch rounded-lg bg-[var(--fill-field)] max-w-full overflow-x-auto ${
        // Flush drops the inset only. It used to carry buttonStyles' SHAPE
        // shadow, a light-only rgba that vanished on dark; SHAPE itself lost
        // its shadow when the toolbar matched claude.ai (nothing in that row
        // casts one), so the track follows (2026-12-09 drift sweep).
        flush ? '' : 'p-px'
      } ${className}`}
    >
      {thumb && (
        <span
          aria-hidden="true"
          className={`absolute slide-motion transition-[left,width] duration-[var(--dur-toggle)] motion-reduce:transition-none ${
            // Flush, the thumb IS the track's full height, so it inherits the
            // track's radius; inset, it sits inside and takes the smaller one.
            //
            // The fill changes with it. Flush, the thumb takes
            // --color-mauve-cream in EVERY position — index.css defines that
            // wash as "I'm currently inside this", and which view you are
            // currently inside is the only question this control answers. The
            // sidebar nav is the precedent: its Boards row is washed while you
            // are on Boards even though Boards is where you land.
            //
            // It deliberately does NOT wash only the non-default option. A
            // radiogroup has no off state — every option is a valid resting
            // place — so there is no departure to report, and encoding one
            // would both claim the second view is a modified state you should
            // return from, and pre-commit an undesigned feature to "the first
            // option is home".
            //
            // Nor --surface-card, which is not a selection token anywhere in
            // the app and does not survive the theme flip: light, it is #FFFFFF
            // against a #EBEAE8 track and reads as the lightest thing in the
            // row; dark, it is #22211F against a #2C2B28 track and becomes the
            // darkest. mauve-cream is defined per theme for exactly this
            // adjacency.
            //
            // Inset, none of this applies — there the thumb is a raised surface
            // marking a selection, not a control reporting state, so it stays
            // --surface-card, where its border and shadow do the separating.
            //
            // Flush it also carries no shadow and no border. The track is the
            // object sitting in a button's slot and it casts the button's
            // shadow; a second shadow nested inside reads as two stacked
            // surfaces where there is one. Inset, the thumb genuinely does
            // float above its track, so there it keeps both.
            flush
              ? 'top-0 bottom-0 rounded-lg bg-[var(--color-mauve-cream)]'
              // claude.ai's thumb (2026-12-09): no border or shadow, a faint
              // 1px ring on the 28px track's 1px inset.
              : 'top-px bottom-px rounded-md shadow-[0_0_0_1px_var(--border-subtle)] bg-[var(--surface-card)]'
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
            className={`relative z-[1] flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap px-3 text-body transition-colors duration-[var(--dur-hover)] ease-hover ${
              flush ? 'rounded-lg active:scale-[0.995]' : 'rounded-md'
            } ${
              selected
                ? 'font-medium text-[var(--text-primary)]'
                // The unselected half sits one step down and brightens to full
                // strength on hover. Both variants use the same step: there is
                // no reason for a control to have two idle tones.
                //
                // --text-secondary, NOT --text-muted. Muted clears 3:1 on
                // --surface-page (3.13) but these glyphs sit on a raised
                // surface, and on --surface-raised it drops to 2.83 — under
                // WCAG 1.4.11's floor for an icon that is the whole visible
                // control. Secondary is 5.78 light / 6.08 dark on that track.
                //
                // Deliberately no hover BACKGROUND. --surface-hover is darker
                // than the selection wash, so a hovered half would read as
                // more selected than the selected one.
                //
                // The glyph brightens but does not thicken — fill weight is
                // reserved for the selected half, so hover cannot borrow the
                // one signal that means "this is the current view". That
                // signal matters more than it looks: the wash separates from
                // the track almost entirely by hue (ΔE 4.45 light, of which
                // only 1.32 is luminance), so weight is what survives a
                // greyscale or colour-blind read.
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
