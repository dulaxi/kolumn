import { describe, test, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SegmentedControl from '../components/ui/SegmentedControl'

afterEach(() => cleanup())

const OPTIONS = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

describe('SegmentedControl', () => {
  test('renders a radiogroup with one radio per option', () => {
    render(<SegmentedControl options={OPTIONS} value="light" onChange={() => {}} ariaLabel="Appearance" />)
    expect(screen.getByRole('radiogroup', { name: 'Appearance' })).toBeTruthy()
    expect(screen.getAllByRole('radio')).toHaveLength(3)
  })

  test('marks the selected option aria-checked and gives it the only tab stop', () => {
    render(<SegmentedControl options={OPTIONS} value="light" onChange={() => {}} ariaLabel="Appearance" />)
    const radios = screen.getAllByRole('radio')
    expect(radios[1].getAttribute('aria-checked')).toBe('true')
    expect(radios[1].tabIndex).toBe(0)
    expect(radios[0].getAttribute('aria-checked')).toBe('false')
    expect(radios[0].tabIndex).toBe(-1)
  })

  test('click selects an option', async () => {
    const onChange = vi.fn()
    render(<SegmentedControl options={OPTIONS} value="light" onChange={onChange} ariaLabel="Appearance" />)
    await userEvent.click(screen.getByRole('radio', { name: 'Dark' }))
    expect(onChange).toHaveBeenCalledWith('dark')
  })

  test('arrow keys move the selection and wrap', async () => {
    const onChange = vi.fn()
    render(<SegmentedControl options={OPTIONS} value="dark" onChange={onChange} ariaLabel="Appearance" />)
    screen.getByRole('radio', { name: 'Dark' }).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenCalledWith('system') // wraps past the end
    onChange.mockClear()
    await userEvent.keyboard('{ArrowLeft}')
    expect(onChange).toHaveBeenCalledWith('light')
  })

  test('icon-only options use ariaLabel for the accessible name', () => {
    render(
      <SegmentedControl
        options={[{ value: 'a', icon: <svg data-testid="ic" />, ariaLabel: 'Alpha' }, { value: 'b', label: 'Beta' }]}
        value="a"
        onChange={() => {}}
        ariaLabel="Test"
      />,
    )
    expect(screen.getByRole('radio', { name: 'Alpha' })).toBeTruthy()
  })

  test('flush drops the track inset so the thumb fills it', () => {
    // Inset, the thumb is 4px shorter than the plain buttons beside it in the
    // board toolbar — and being the only light object in the row, it is what
    // the eye measures those buttons against.
    const opts = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]

    const { container: inset, unmount } = render(
      <SegmentedControl options={opts} value="a" onChange={() => {}} ariaLabel="Inset" />,
    )
    const insetTrack = inset.querySelector('[role=radiogroup]').getAttribute('class')
    // claude.ai's 28px track with a 1px inset (2026-12-09).
    expect(insetTrack).toMatch(/(^|\s)p-px(\s|$)/)
    expect(insetTrack).toMatch(/(^|\s)h-control(\s|$)/)
    expect(insetTrack).toContain('bg-[var(--fill-field)]')
    expect(inset.querySelector('span[aria-hidden="true"]').getAttribute('class')).toContain('top-px')
    unmount()

    const { container: flush } = render(
      <SegmentedControl options={opts} value="a" onChange={() => {}} ariaLabel="Flush" flush />,
    )
    const flushTrack = flush.querySelector('[role=radiogroup]').getAttribute('class')
    expect(flushTrack).not.toMatch(/(^|\s)p-0\.5(\s|$)/)
    const thumb = flush.querySelector('span[aria-hidden="true"]').getAttribute('class')
    expect(thumb).toMatch(/(^|\s)top-0(\s|$)/)
    expect(thumb).toMatch(/(^|\s)bottom-0(\s|$)/)
    // Filling the track, the thumb takes the track's radius rather than the
    // smaller one meant for a shape sitting inside it.
    expect(thumb).toContain('rounded-lg')
    expect(thumb).not.toContain('rounded-md')
  })

  test('flush also matches the skin of the buttons beside it', () => {
    const opts = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]
    const render1 = (props) => {
      const { container, unmount } = render(
        <SegmentedControl options={opts} value="a" onChange={() => {}} ariaLabel="T" {...props} />,
      )
      const out = {
        track: container.querySelector('[role=radiogroup]').getAttribute('class'),
        thumb: container.querySelector('span[aria-hidden="true"]').getAttribute('class'),
        unselected: [...container.querySelectorAll('[role=radio]')]
          .find((e) => e.getAttribute('aria-checked') === 'false').getAttribute('class'),
      }
      unmount()
      return out
    }

    const inset = render1({})
    const flush = render1({ flush: true })

    // The track sits in a button's slot, so it matches the buttons: they
    // cast no shadow (claude.ai's toolbar), so neither does it. The old
    // light-only rgba vanished on dark (2026-12-09 drift sweep).
    expect(flush.track).not.toContain('shadow')
    expect(flush.track).not.toContain('p-px')
    expect(inset.track).toContain('p-px')

    // The thumb sits inside the track and casts nothing — a shadow nested in a
    // shadow reads as two stacked surfaces where there is one. Same for the
    // border: white on --surface-raised separates them without an outline.
    expect(flush.thumb).not.toContain('shadow')
    expect(flush.thumb).not.toContain('border')
    // Inset, claude.ai's thumb: no border or drop shadow, only a faint 1px
    // ring (2026-12-09).
    expect(inset.thumb).toContain('shadow-[0_0_0_1px_var(--border-subtle)]')
    expect(inset.thumb).not.toContain('shadow-sm')
    expect(inset.thumb).not.toMatch(/(^|\s)border(\s|$)/)

    // Flush the thumb is a state wash, inset it is a raised surface — see the
    // wash test below for why.
    expect(flush.thumb).toContain('bg-[var(--color-mauve-cream)]')
    expect(inset.thumb).toContain('bg-[var(--surface-card)]')

    // The unselected half brightens on hover with no hover background, which
    // would be darker than the selection wash and so read as more selected
    // than the selected half.
    expect(flush.unselected).toContain('hover:text-[var(--text-primary)]')
    expect(flush.unselected).not.toContain('hover:bg-')
    expect(inset.unselected).not.toContain('hover:bg-')

    // One idle tone for both variants, and it is --text-secondary rather than
    // --text-muted: muted clears 3:1 on --surface-page but only reaches 2.83
    // on --surface-raised, which is the surface these glyphs actually sit on.
    // An icon-only segment IS the control, so WCAG 1.4.11 applies to it.
    expect(flush.unselected).toContain('text-[var(--text-secondary)]')
    expect(inset.unselected).toContain('text-[var(--text-secondary)]')
    expect(flush.unselected).not.toContain('text-[var(--text-muted)]')
  })

  test('flush: every selected option takes the same wash, default or not', () => {
    // index.css defines --color-mauve-cream as "I'm currently inside this",
    // and which view you are inside is all this control reports. A radiogroup
    // has no off state, so there is no departure to mark — washing only the
    // non-first option would claim the second view is a modified state to
    // return from, and would pre-commit which option counts as home.
    const opts = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]
    const thumbFor = (value, props = {}) => {
      const { container, unmount } = render(
        <SegmentedControl options={opts} value={value} onChange={() => {}} ariaLabel="T" {...props} />,
      )
      const cls = container.querySelector('span[aria-hidden="true"]').getAttribute('class')
      unmount()
      return cls
    }

    expect(thumbFor('a', { flush: true })).toContain('bg-[var(--color-mauve-cream)]')
    expect(thumbFor('b', { flush: true })).toContain('bg-[var(--color-mauve-cream)]')

    // --surface-card is not a selection token and inverts across themes:
    // #FFFFFF on a #F2EDE8 track in light, #262624 on #2E2E2B in dark — the
    // lightest object in the row becomes the darkest.
    expect(thumbFor('a', { flush: true })).not.toContain('bg-[var(--surface-card)]')
    // ...nor --surface-raised, which is the track's own colour in a toolbar.
    expect(thumbFor('a', { flush: true })).not.toContain('surface-raised')

    // Inset marks a selection with a raised surface, so it keeps white and a
    // faint ring does the separating.
    expect(thumbFor('b')).toContain('bg-[var(--surface-card)]')
    expect(thumbFor('b')).not.toContain('mauve')
  })

  test('hover brightens the unselected glyph without thickening it', () => {
    // Fill weight is the selected half's signal. If hover could borrow it, the
    // control would momentarily show two current views.
    const Icon = (props) => <svg data-testid={'i-' + props['data-v']} data-weight={props.weight} />
    const { container } = render(
      <SegmentedControl
        options={[
          { value: 'a', icon: <Icon data-v="a" />, ariaLabel: 'A' },
          { value: 'b', icon: <Icon data-v="b" />, ariaLabel: 'B' },
        ]}
        value="a" onChange={() => {}} ariaLabel="T" flush
      />,
    )
    // Only the selected glyph is filled; the other stays regular in every
    // state, hover included — there is no hover: variant touching weight.
    expect(screen.getByTestId('i-a').getAttribute('data-weight')).toBe('fill')
    expect(screen.getByTestId('i-b').getAttribute('data-weight')).toBe('regular')

    const unselected = [...container.querySelectorAll('[role=radio]')]
      .find((e) => e.getAttribute('aria-checked') === 'false').getAttribute('class')
    expect(unselected).toContain('hover:text-[var(--text-primary)]')
    expect(unselected).not.toContain('hover:bg-')
  })

  test('the selected icon only takes Phosphor fill weight when asked', () => {
    // The board toolbar opts out: its icons are line drawings whose meaning
    // lives in the strokes, and the sliding thumb already marks the selection.
    const Icon = (props) => <svg data-testid="icon" data-weight={props.weight} />
    const opts = [{ value: 'a', icon: <Icon />, ariaLabel: 'Alpha' }]

    const { unmount } = render(
      <SegmentedControl options={opts} value="a" onChange={() => {}} ariaLabel="On" />,
    )
    expect(screen.getByTestId('icon').getAttribute('data-weight')).toBe('fill')
    unmount()

    render(
      <SegmentedControl options={opts} value="a" onChange={() => {}} ariaLabel="Off" fillSelectedIcon={false} />,
    )
    expect(screen.getByTestId('icon').getAttribute('data-weight')).toBe('regular')
  })
})
