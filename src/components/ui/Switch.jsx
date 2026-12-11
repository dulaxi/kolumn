import { forwardRef } from 'react'

function mergeClassNames(...parts) {
  return parts.filter(Boolean).join(' ')
}

// claude.ai's switch (2026-12-10): a 32×18 pill that turns the accent blue
// when on; a 14px white thumb inset 2px slides 14px across. Off track is
// --switch-track-off (20% ink), --switch-track-off-hover (35%) under the
// pointer (pick 48). Focus is Button's 1px blue ring + halo, 1px out so it
// still shows against the blue track. Motion is transform +
// colour only (DESIGN.md §7): the track's colour on --dur-hover, the
// thumb's travel on --dur-toggle. .switch-thumb is in both reduced-motion
// lists in index.css (OS setting and Settings → Accessibility), so the
// thumb jumps instead of sliding there.
const TRACK =
  'relative shrink-0 inline-block w-8 h-[18px] p-0 rounded-full cursor-pointer ' +
  'transition-colors duration-[var(--dur-hover)] ease-hover ' +
  'focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-[var(--fill-accent)] focus-visible:shadow-[var(--focus-halo)] ' +
  'disabled:opacity-40 disabled:cursor-not-allowed'

const THUMB =
  'switch-thumb absolute top-0.5 left-0.5 w-3.5 h-3.5 rounded-full bg-[var(--fill-on-accent)] ' +
  'shadow-[0_1px_2px_var(--border-default)] transition-transform duration-[var(--dur-toggle)] pointer-events-none'

const Switch = forwardRef(function Switch(
  // `error` (from Field) is aria-invalid only: DESIGN.md gives an invalid
  // switch no look of its own, and either position is a valid answer.
  { checked = false, onCheckedChange, disabled = false, error = false, label, id, className = '', labelClassName = '', ...rest },
  ref,
) {
  const track = (
    <button
      ref={ref}
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-invalid={error || undefined}
      disabled={disabled}
      onClick={() => onCheckedChange?.(!checked)}
      className={mergeClassNames(
        TRACK,
        checked ? 'bg-[var(--fill-accent)]' : 'bg-[var(--switch-track-off)] enabled:hover:bg-[var(--switch-track-off-hover)]',
        label ? '' : className,
      )}
      {...rest}
    >
      <span
        data-thumb
        aria-hidden="true"
        className={mergeClassNames(THUMB, checked ? 'translate-x-[14px]' : 'translate-x-0')}
      />
    </button>
  )

  if (!label) return track

  return (
    <label
      className={mergeClassNames(
        'flex items-center gap-3 select-none',
        disabled ? 'cursor-not-allowed' : 'cursor-pointer',
        className,
      )}
    >
      {track}
      <span
        // labelClassName replaces the default colour (one class per
        // property); disabled dims the whole label instead of recolouring it.
        className={mergeClassNames(
          'text-body',
          labelClassName || 'text-[var(--text-primary)]',
          disabled ? 'opacity-40' : '',
        )}
      >
        {label}
      </span>
    </label>
  )
})

export default Switch
